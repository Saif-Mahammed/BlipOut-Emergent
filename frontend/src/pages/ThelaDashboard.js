import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";
import { LogOut, MapPin, RadioTower } from "lucide-react";
import ThelaPin from "@/components/store/ThelaPin";
import AccountDeletionZone from "@/components/AccountDeletionZone";
import { ErrorState } from "@/components/Primitives";

export default function ThelaDashboard() {
  const { user, signOut, sessionError, retrySession } = useAuth();

  return (
    <div data-testid="page-thela" className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-100 bg-white px-4 py-4 shadow-card sm:px-6">
        <Link to="/thela" className="flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-700 text-white"><RadioTower className="h-5 w-5" aria-hidden="true" /></span>
          <span><span className="block text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">BlipOut</span><span className="block text-lg font-semibold text-slate-900">Thela</span></span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-600 sm:inline">{user?.name || "Thela seller"}</span>
          <button type="button" onClick={() => { signOut(); window.location.assign("/"); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-800"><LogOut className="h-4 w-4" aria-hidden="true" />Sign out</button>
        </div>
      </header>

      <section className="mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-violet-900 via-violet-800 to-indigo-800 px-5 py-7 text-white shadow-card sm:mt-8 sm:px-8 sm:py-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Street cart workspace</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Be easy to find nearby.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-violet-100 sm:text-base">Go live when you are ready to serve. Your location appears to nearby customers while sharing is active. Your Thela account is separate from Store management.</p>
      </section>

      <section className="mt-6 rounded-3xl border border-violet-100 bg-white p-5 shadow-card sm:p-7" aria-labelledby="thela-location-title">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 id="thela-location-title" className="text-lg font-semibold text-slate-900">Live location</h2><p className="mt-1 text-sm leading-6 text-slate-600">Use your phone’s GPS to start sharing. Keep this page open while your cart is serving customers.</p></div>
        </div>
        {sessionError ? <div className="mt-5"><ErrorState testid="thela-session-error" message={sessionError} onRetry={retrySession} /></div> : <ThelaPin store={{}} />}
        <div className="mt-5 rounded-2xl bg-violet-50/70 p-4 text-sm leading-6 text-violet-950">
          <p className="font-semibold">If location won’t start</p>
          <p className="mt-1">Allow location access for blipout.com, turn on GPS, and retry outdoors. Live status appears only after the server accepts a location update.</p>
        </div>
      </section>

      <AccountDeletionZone accountLabel="Thela account" />
    </div>
  );
}
