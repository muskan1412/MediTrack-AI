import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Mail, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [demoToken, setDemoToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSuccessMsg(res.data.message || 'Password reset instructions dispatched.');
      if (res.data.demoResetToken) {
        setDemoToken(res.data.demoResetToken);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Password reset request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex w-12 h-12 rounded-xl bg-navy-900 text-teal-400 items-center justify-center shadow-md">
              <Shield className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-navy-950">Password Recovery</h2>
            <p className="text-xs text-slate-500">
              Enter your registered clinical or patient email to receive reset instructions
            </p>
          </div>

          {successMsg ? (
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 space-y-3">
              <div className="flex items-center gap-2 font-bold text-xs">
                <CheckCircle2 className="w-5 h-5 text-teal-600" />
                <span>Verification Dispatch Successful</span>
              </div>
              <p className="text-xs leading-relaxed">{successMsg}</p>
              {demoToken && (
                <div className="mt-2 p-2 rounded bg-white border border-teal-300 text-[11px] font-mono text-slate-800">
                  <span className="font-bold text-teal-700">Security Reset Token:</span> {demoToken}
                </div>
              )}
              <Link
                to="/login"
                className="mt-3 block text-center py-2 rounded-lg bg-teal-600 text-white font-bold text-xs"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@medtrack.ai"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-navy-900 text-white font-bold text-xs uppercase tracking-wider hover:bg-navy-800 disabled:opacity-50 transition-all shadow-md flex items-center justify-center gap-2"
              >
                {loading ? 'Sending Instructions...' : 'Send Recovery Link'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          <div className="text-center text-xs text-slate-500">
            Remembered your credentials?{' '}
            <Link to="/login" className="text-teal-600 font-bold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
