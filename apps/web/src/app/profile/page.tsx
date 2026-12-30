'use client';

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../lib/api';
import Link from 'next/link';

type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authenticatedFetch('/api/users/me')
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load profile.');
        setProfile(await response.json());
      })
      .catch((cause) => {
        console.error(cause);
        setError('We could not load your account information.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="profile-loading" aria-label="Loading profile"><span /><span /><span /></div>;
  }

  if (error || !profile) {
    return (
      <div className="profile-state" role="alert">
        <h1>Profile unavailable</h1>
        <p>{error || 'Account information could not be loaded.'}</p>
      </div>
    );
  }

  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="profile-page">
      <header className="profile-header">
        <div>
          <span className="section-kicker">Account</span>
          <h1>Profile</h1>
          <p>Review the account information associated with your CareerCompiler workspace.</p>
        </div>
      </header>

      <section className="profile-card">
        <div className="profile-card-identity">
          <span className="profile-avatar" aria-hidden="true">{initials || 'CC'}</span>
          <div>
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
          </div>
          <span className="profile-role">{profile.role}</span>
        </div>
        <div className="profile-details">
          <div><span>Name</span><strong>{profile.name}</strong></div>
          <div><span>Email</span><strong>{profile.email}</strong></div>
          <div><span>Account role</span><strong>{profile.role}</strong></div>
          <div><span>User ID</span><strong className="profile-user-id">{profile.id}</strong></div>
        </div>
      </section>

      <section className="profile-note">
        <h2>Account management</h2>
        <p>Production sign-in and account editing are not available in the current development authentication flow.</p>
        <Link href="/dashboard/settings">View workspace settings</Link>
      </section>
    </div>
  );
}
