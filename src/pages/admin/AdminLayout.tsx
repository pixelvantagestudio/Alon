import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Mic2, Star, Mail, Share2, FileText, HeartHandshake, Settings, Image as ImageIcon, Inbox, HelpCircle, Briefcase, History, Map as MapIcon, Megaphone, Users, UserCog, LogOut, Handshake } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { supabase } from '../../lib/supabase'
import { Wordmark } from '../../components/Layout'
import { btn } from '../../components/ui'
const groups = [
  ['Overview', [['/admin', 'Dashboard', LayoutDashboard], ['/admin/activity', 'Activity Log', History]]],
  ['Website', [['/admin/content', 'Website Content', FileText], ['/admin/images', 'Images', ImageIcon], ['/admin/announcements', 'Announcements', Megaphone], ['/admin/development-updates', 'Development Updates', MapIcon], ['/admin/faq', 'FAQ', HelpCircle], ['/admin/social', 'Social Media', Share2]]],
  ['Community', [['/admin/applications', 'Artist Applications', Mic2], ['/admin/founding', 'Founding Artists', Star], ['/admin/waitlist', 'Waitlist', Mail], ['/admin/inquiries', 'Contact Inquiries', Inbox]]],
  ['Partnerships', [['/admin/partnerships', 'Label Partnerships', Handshake], ['/admin/partners', 'Partner Directory', Users], ['/admin/sponsorships', 'Sponsorship Inquiries', Briefcase]]],
  ['Fundraising', [['/admin/support', 'Fundraising', HeartHandshake]]],
  ['Settings', [['/admin/settings', 'General Settings', Settings], ['/admin/account', 'Account Settings', UserCog]]]] as const
export default function AdminLayout() {
  const { session, isAdmin, loading } = useAuth()
  if (loading) return <p className="p-8 text-mist">Checking access…</p>
  if (!session) return <Navigate to="/admin/login" replace/>
  if (!isAdmin) return <div className="mx-auto max-w-md p-8"><h1 className="text-2xl font-bold">Not authorized</h1>
    <p className="my-4 text-mist">This account does not have administrator access.</p><button className={btn} onClick={() => supabase.auth.signOut()}>Sign out</button></div>
  return <div className="min-h-screen md:flex">
    <aside className="md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-mist/20 p-4 md:min-h-screen">
      <div className="mb-4 flex items-center justify-between"><Wordmark/><span className="text-xs text-mist">Admin</span></div>
      <nav aria-label="Admin" className="flex md:flex-col gap-1 overflow-x-auto">{groups.map(([h, items]) => <div key={h} className="contents">{h && <p className="hidden md:block text-[11px] uppercase tracking-widest text-mist/60 mt-4 mb-1 px-3">{h}</p>}{items.map(([to, label, Icon]) =>
        <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `flex items-center gap-2 px-3 py-2 text-sm whitespace-nowrap ${isActive ? 'bg-teal text-sand' : 'text-mist hover:text-sand'}`}>
          <Icon size={16}/>{label}</NavLink>)}</div>)}
        <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-2 px-3 py-2 text-sm text-mist hover:text-sand md:mt-4 whitespace-nowrap"><LogOut size={16}/>Sign out</button>
      </nav></aside>
    <main className="flex-1 p-4 md:p-8 min-w-0 overflow-x-hidden"><Outlet/></main></div>
}
