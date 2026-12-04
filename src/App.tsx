import ArtistProfile from './pages/ArtistProfile'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Support from './pages/Support'
import Legal from './pages/Legal'
import ConfigError from './components/ConfigError'
import { configured } from './lib/supabase'
import Images from './pages/admin/Images'
import { Announcements, FaqAdmin, Partners, PartnershipsContent, SponsorshipsContent } from './pages/admin/Crud'
import DevUpdatesAdmin from './pages/admin/DevUpdates'
import { Faq, NotFound } from './pages/Extra'
import Inquiries from './pages/admin/Inquiries'
import Activity from './pages/admin/Activity'
import { Partnerships, Sponsorships } from './pages/Business'
import { PartnershipCrm, SponsorCrm } from './pages/admin/BizAdmin'
import DevelopmentUpdates from './pages/DevelopmentUpdates'
import Founding from './pages/Founding'
import Listeners from './pages/Listeners'
import { About, Artists, Contact } from './pages/Info'
import { AuthProvider } from './lib/auth'
import AdminLayout from './pages/admin/AdminLayout'
import Login from './pages/admin/Login'
import Reset from './pages/admin/Reset'
import Overview from './pages/admin/Overview'
import Applications from './pages/admin/Applications'
import Waitlist from './pages/admin/Waitlist'
import Socials from './pages/admin/Socials'
import Content from './pages/admin/Content'
import SupportAdmin from './pages/admin/SupportAdmin'
import Settings from './pages/admin/Settings'
import Account from './pages/admin/Account'
function FoundingRedirect() {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: '/founding-artists', search, hash }} replace/>
}
export default function App() {
  if (!configured) return <ConfigError/>
  return <Routes>
    <Route path="admin" element={<AuthProvider><Outlet/></AuthProvider>}>
      <Route path="login" element={<Login/>}/><Route path="reset" element={<Reset/>}/>
      <Route element={<AdminLayout/>}>
        <Route index element={<Overview/>}/><Route path="applications" element={<Applications/>}/><Route path="founding" element={<Applications founding/>}/>
        <Route path="waitlist" element={<Waitlist/>}/><Route path="social" element={<Socials/>}/><Route path="content" element={<Content/>}/><Route path="images" element={<Images/>}/>
        <Route path="development-updates" element={<DevUpdatesAdmin/>}/><Route path="roadmap" element={<Navigate to="/admin/development-updates" replace/>}/><Route path="changelog" element={<Navigate to="/admin/development-updates?tab=changelog" replace/>}/>
        <Route path="announcements" element={<Announcements/>}/><Route path="partners" element={<Partners/>}/><Route path="faq" element={<FaqAdmin/>}/><Route path="inquiries" element={<Inquiries/>}/>
        <Route path="partnerships" element={<PartnershipCrm/>}/><Route path="partnerships/content" element={<PartnershipsContent/>}/>
        <Route path="sponsorships" element={<SponsorCrm/>}/><Route path="sponsorships/content" element={<SponsorshipsContent/>}/>
        <Route path="activity" element={<Activity/>}/><Route path="support" element={<SupportAdmin/>}/><Route path="settings" element={<Settings/>}/><Route path="account" element={<Account/>}/>
        <Route path="*" element={<Navigate to="/admin" replace/>}/>
      </Route></Route>
    <Route element={<Layout/>}>
      <Route index element={<Home/>}/><Route path="support" element={<Support/>}/><Route path="founding-artists" element={<Founding/>}/><Route path="founding-100" element={<FoundingRedirect/>}/><Route path="listeners" element={<Listeners/>}/>
      <Route path="about" element={<About/>}/><Route path="artists" element={<Artists/>}/><Route path="artists/:artistId" element={<ArtistProfile/>}/><Route path="contact" element={<Contact/>}/>
      <Route path="privacy" element={<Legal key="privacy" policy="privacy"/>}/><Route path="terms" element={<Legal key="terms" policy="terms"/>}/>
      <Route path="cookies" element={<Legal key="cookie" policy="cookie"/>}/><Route path="copyright" element={<Legal key="copyright" policy="copyright"/>}/>
      <Route path="faq" element={<Faq/>}/><Route path="development-updates" element={<DevelopmentUpdates/>}/>
      <Route path="partnerships" element={<Partnerships/>}/><Route path="sponsorships" element={<Sponsorships/>}/>
      {/* Retired pages: keep old links working */}
      <Route path="roadmap" element={<Navigate to="/development-updates" replace/>}/><Route path="changelog" element={<Navigate to="/development-updates" replace/>}/>
      <Route path="investors" element={<Navigate to="/contact" replace/>}/><Route path="services" element={<Navigate to="/" replace/>}/>
      <Route path="press" element={<Navigate to="/" replace/>}/><Route path="newsletter" element={<Navigate to="/" replace/>}/>
      <Route path="*" element={<NotFound/>}/>
    </Route></Routes>
}
