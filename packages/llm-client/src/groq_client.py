"""
Groq LLM Client — LangChain-backed abstraction for CareerCompiler agents.

Design:
- Primary model: llama-3.3-70b-versatile (strong reasoning)
- Fast model:    llama-3.1-8b-instant    (cheap extraction tasks)
- All calls use structured output (JSON schema-validated) where possible
- Retries handled by tenacity with exponential backoff
- Provider can be swapped by changing the underlying ChatModel

Usage:
    client = GroqClient.from_env()
    response = await client.chat("Summarize this resume section", system_prompt="...")
    structured = await client.structured_chat(prompt, schema=MyPydanticModel)
"""

from __future__ import annotations

import logging
import os
import re
from pathlib import Path
from typing import Any, Optional, Type, TypeVar

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.output_parsers import JsonOutputParser
from langchain_groq import ChatGroq
from pydantic import BaseModel
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)

# ─── Constants ────────────────────────────────────────────────────────────────
DEFAULT_PRIMARY_MODEL = "llama-3.3-70b-versatile"
DEFAULT_FAST_MODEL = "llama-3.1-8b-instant"
DEFAULT_TEMPERATURE = 0.1   # low temperature for factual, deterministic outputs
DEFAULT_MAX_TOKENS = 4096
MAX_RETRIES = 3
DEFAULT_RATE_LIMIT_RETRY_SECONDS = 30


class LLMError(Exception):
    """Raised when LLM call fails after all retries."""


class RateLimitError(LLMError):
    """Raised when the provider reports a temporary token or request limit."""

    def __init__(self, message: str, retry_after: float = DEFAULT_RATE_LIMIT_RETRY_SECONDS):
        super().__init__(message)
        self.retry_after = retry_after


def _retry_after_seconds(exc: Exception) -> float:
    match = re.search(r"try again in ([0-9]+(?:\.[0-9]+)?)s", str(exc), re.IGNORECASE)
    if match:
        return float(match.group(1)) + 1
    return DEFAULT_RATE_LIMIT_RETRY_SECONDS


def _raise_provider_error(exc: Exception) -> None:
    message = str(exc)
    if "429" in message or "rate_limit_exceeded" in message.lower():
        raise RateLimitError(message, _retry_after_seconds(exc)) from exc
    raise LLMError(message) from exc


class GroqClient:
    """
    Thin wrapper around LangChain ChatGroq.
    Provides sync and async chat + structured-output helpers.
    """

    def __init__(
        self,
        api_key: str,
        primary_model: str = DEFAULT_PRIMARY_MODEL,
        fast_model: str = DEFAULT_FAST_MODEL,
        temperature: float = DEFAULT_TEMPERATURE,
        max_tokens: int = DEFAULT_MAX_TOKENS,
    ) -> None:
        self._api_key = api_key
        self._primary_model_name = primary_model
        self._fast_model_name = fast_model
        self._temperature = temperature
        self._max_tokens = max_tokens

        self._primary_llm = ChatGroq(
            api_key=api_key,
            model=primary_model,
            temperature=temperature,
            max_tokens=max_tokens,
            max_retries=1,
        )
        self._fast_llm = ChatGroq(
            api_key=api_key,
            model=fast_model,
            temperature=temperature,
            max_tokens=max_tokens,
            max_retries=1,
        )

    @classmethod
    def from_env(cls) -> "GroqClient":
        """Create client from environment variables."""
        try:
            from dotenv import load_dotenv

            explicit_env_file = os.getenv("ENV_FILE")
            cwd_env_file = Path.cwd() / ".env"
            dotenv_path = Path(explicit_env_file) if explicit_env_file else cwd_env_file
            if dotenv_path.is_file():
                load_dotenv(dotenv_path=dotenv_path)
        except ImportError:
            pass
            
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise EnvironmentError("GROQ_API_KEY environment variable is not set")
        return cls(
            api_key=api_key,
            primary_model=os.environ.get("GROQ_MODEL_PRIMARY", DEFAULT_PRIMARY_MODEL),
            fast_model=os.environ.get("GROQ_MODEL_FAST", DEFAULT_FAST_MODEL),
        )

    def _build_messages(
        self, prompt: str, system_prompt: Optional[str] = None
    ) -> list:
        messages = []
        if system_prompt:
            messages.append(SystemMessage(content=system_prompt))
        messages.append(HumanMessage(content=prompt))
        return messages

    @retry(
        retry=retry_if_exception_type(Exception),
        stop=stop_after_attempt(MAX_RETRIES),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        reraise=True,
    )
    def chat(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        use_fast_model: bool = False,
    ) -> str:
        """
        Synchronous chat call. Returns text response.
        Use use_fast_model=True for cheap extraction tasks.
        """
        llm = self._fast_llm if use_fast_model else self._primary_llm
        messages = self._build_messages(prompt, system_prompt)
        try:
            response = llm.invoke(messages)
            return response.content
        except Exception as exc:
            logger.error("Groq chat failed: %s", exc)
            _raise_provider_error(exc)

    @retry(
        retry=retry_if_exception_type(Exception),
        stop=stop_after_attempt(MAX_RETRIES),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        reraise=True,
    )
    async def achat(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        use_fast_model: bool = False,
    ) -> str:
        """Async chat call. Returns text response."""
        llm = self._fast_llm if use_fast_model else self._primary_llm
        messages = self._build_messages(prompt, system_prompt)
        try:
            response = await llm.ainvoke(messages)
            return response.content
        except Exception as exc:
            logger.error("Groq async chat failed: %s", exc)
            _raise_provider_error(exc)

    def structured_chat(
        self,
        prompt: str,
        schema: Type[T],
        system_prompt: Optional[str] = None,
        use_fast_model: bool = False,
    ) -> T:
        """
        Chat call that parses the LLM response into a Pydantic model.
        The schema is serialized to JSON schema and injected into the prompt.
        """
        llm = self._fast_llm if use_fast_model else self._primary_llm
        parser = JsonOutputParser(pydantic_object=schema)
        format_instructions = parser.get_format_instructions()

        full_prompt = f"{prompt}\n\n{format_instructions}"
        messages = self._build_messages(full_prompt, system_prompt)

        try:
            response = llm.invoke(messages)
            parsed_dict = parser.parse(response.content)
            return schema(**parsed_dict)
        except Exception as exc:
            logger.error("Groq structured chat failed: %s", exc)
            _raise_provider_error(exc)

    async def astructured_chat(
        self,
        prompt: str,
        schema: Type[T],
        system_prompt: Optional[str] = None,
        use_fast_model: bool = False,
    ) -> T:
        """Async structured chat call."""
        llm = self._fast_llm if use_fast_model else self._primary_llm
        parser = JsonOutputParser(pydantic_object=schema)
        format_instructions = parser.get_format_instructions()

        full_prompt = f"{prompt}\n\n{format_instructions}"
        messages = self._build_messages(full_prompt, system_prompt)

        try:
            response = await llm.ainvoke(messages)
            parsed_dict = parser.parse(response.content)
            return schema(**parsed_dict)
        except Exception as exc:
            logger.error("Groq async structured chat failed: %s", exc)
            _raise_provider_error(exc)

    def health_check(self) -> dict[str, Any]:
        """
        Verify Groq API connectivity. Called on startup.
        Returns a dict with status and model info.
        """
        try:
            response = self._fast_llm.invoke([HumanMessage(content="ping")])
            return {
                "status": "ok",
                "primary_model": self._primary_model_name,
                "fast_model": self._fast_model_name,
                "provider": "groq",
            }
        except Exception as exc:
            logger.warning("Groq health check failed: %s", exc)
            return {
                "status": "degraded",
                "error": str(exc),
                "provider": "groq",
            }


# ─── Module-level factory ─────────────────────────────────────────────────────
_client: Optional[GroqClient] = None


def get_llm_client() -> GroqClient:
    """
    Return the singleton GroqClient instance.
    Call this from FastAPI dependency injection.
    """
    global _client
    if _client is None:
        _client = GroqClient.from_env()
    return _client
