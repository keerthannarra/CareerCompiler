import { ImageResponse } from "next/og";

export const alt =
  "CareerCompiler — AI Resume Engineering Platform for tailored, ATS-friendly PDF resumes";
export const size = {
  width: 1200,
  height: 627,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "52px 60px",
          backgroundColor: "#f6f7f9",
          backgroundImage:
            "radial-gradient(circle at 90% 12%, #efeffb 0%, rgba(239, 239, 251, 0) 48%)",
          color: "#111827",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "12px",
                backgroundColor: "#5b55d6",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              CC
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              <span>Career</span>
              <span style={{ color: "#5b55d6" }}>Compiler</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: "999px",
              backgroundColor: "#efeffb",
              color: "#5b55d6",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            AI Resume Engineering Platform
          </div>
        </div>

        {/* Main card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            padding: "40px 44px",
            borderRadius: "20px",
            backgroundColor: "#ffffff",
            border: "1px solid #dfe3e8",
            boxShadow: "0 12px 32px rgba(16, 24, 40, 0.06)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "50px",
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#111827",
            }}
          >
            Optimize for the role you want.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "25px",
              lineHeight: 1.4,
              color: "#626978",
              maxWidth: "960px",
            }}
          >
            Upload your master PDF resume and target job description to generate
            tailored, ATS-friendly resume variants with AI matching and scoring.
          </div>
        </div>

        {/* Feature pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          {[
            "Master PDF Resume",
            "Job Description Matching",
            "ATS Scorecard",
            "Tailored PDF Export",
          ].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 18px",
                borderRadius: "10px",
                backgroundColor: "#ffffff",
                border: "1px solid #dfe3e8",
                color: "#111827",
                fontSize: "18px",
                fontWeight: 500,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
