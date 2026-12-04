export default function ConfigError() {
  return <div className="mx-auto max-w-xl p-10"><h1 className="text-2xl font-bold">Site configuration missing</h1>
    <p className="mt-4 text-mist">This build has no Supabase connection. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (Cloudflare Pages → Settings → Variables and Secrets, or a local <code>.env</code>) and rebuild.</p></div>
}
