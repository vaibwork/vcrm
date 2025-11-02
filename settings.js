import { useState } from 'react';
import Layout from '../Layout';
import { useData } from '../DataContext';
import { useRouter } from 'next/router';

/**
 * Settings page exposes the login credentials for editing. Users can
 * update their ID and password here; changes take effect immediately
 * on save. For security the password is not displayed in plain text.
 */
export default function SettingsPage() {
  const data = useData();
  const {
    credentials,
    updateCredentials,
    loggedIn,
    gstApiKey,
    updateGstApiKey,
    supabaseUrl,
    supabaseKey,
    updateSupabaseConfig,
  } = data;
  const router = useRouter();
  if (typeof window !== 'undefined' && !loggedIn) {
    router.replace('/');
    return null;
  }
  const [id, setId] = useState(credentials.id);
  const [password, setPassword] = useState(credentials.password);
  const [apiKey, setApiKey] = useState(gstApiKey || '');
  const [sbUrl, setSbUrl] = useState(supabaseUrl || '');
  const [sbKey, setSbKey] = useState(supabaseKey || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    updateCredentials(id, password);
    updateGstApiKey(apiKey);
    updateSupabaseConfig(sbUrl, sbKey);
    alert('Settings updated');
  };

  return (
    <Layout>
      <h1>Settings</h1>
      <div className="card">
        <h3>Change Login Credentials</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="id">User ID</label>
          <input name="id" id="id" value={id} onChange={(e) => setId(e.target.value)} required />
          <label htmlFor="pwd">Password</label>
          <input
            name="pwd"
            id="pwd"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <hr />
          <h4>GST API Key</h4>
          <p style={{ fontSize: '0.9rem' }}>
            Provide your RapidAPI key for GST number lookup. Sign up at
            RapidAPI and subscribe to a GST verification API such as GSTIN Info API【75518225209586†L10-L33】.
          </p>
          <label htmlFor="apikey">API Key</label>
          <input
            name="apikey"
            id="apikey"
            type="text"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter RapidAPI key"
          />
        <hr />
        <h4>Supabase Configuration</h4>
        <p style={{ fontSize: '0.9rem' }}>
          To synchronise your CRM data across devices, configure a Supabase project. Enter
          your Supabase project URL and anon key here. Leaving these fields blank will
          disable remote storage and the app will fall back to localStorage.
        </p>
        <label htmlFor="sburl">Supabase URL</label>
        <input
          name="sburl"
          id="sburl"
          type="text"
          value={sbUrl}
          onChange={(e) => setSbUrl(e.target.value)}
          placeholder="https://your-project-ref.supabase.co"
        />
        <label htmlFor="sbkey">Supabase Anon Key</label>
        <input
          name="sbkey"
          id="sbkey"
          type="text"
          value={sbKey}
          onChange={(e) => setSbKey(e.target.value)}
          placeholder="Public anon key"
        />
          <button type="submit" className="primary">
            Save
          </button>
        </form>
      </div>
    </Layout>
  );
}