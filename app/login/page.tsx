'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGoogle() {
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/api/auth/callback` },
      });
      if (error) setError(error.message);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` },
      });
      if (error) {
        setError(error.message);
      } else {
        setSent(true);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="bg-white rounded-lg border border-[#d4d4d4] p-8 w-full max-w-[400px]">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold text-[#222] tracking-tight">
            🍚 여의도 조대리
          </h1>
          <p className="text-sm text-[#808080] mt-2">
            비즈니스는 결국, 밥상에서 이뤄진다
          </p>
        </div>

        {error && (
          <div className="bg-[#fdecea] text-[#e03333] text-sm rounded p-3 mb-4">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white border border-[#d4d4d4] rounded px-4 py-3 text-sm font-bold text-[#222] hover:bg-[#f2f2f2] transition disabled:opacity-50 mb-4 min-h-[48px]"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
          </svg>
          Google로 로그인
        </button>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-[#d4d4d4]" />
          <span className="text-xs text-[#808080] font-medium">또는</span>
          <div className="flex-1 h-px bg-[#d4d4d4]" />
        </div>

        {sent ? (
          <div className="bg-[#fff0eb] text-[#fc5d11] text-sm rounded p-4 text-center">
            <p className="font-bold mb-1">✉️ 메일을 보냈습니다</p>
            <p>{email}로 전송된 링크를 클릭하면 로그인됩니다.</p>
          </div>
        ) : (
          <form onSubmit={handleMagicLink}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="이메일 주소"
              className="w-full bg-[#f2f2f2] border-none rounded px-4 py-3 text-base text-[#222] placeholder:text-[#808080] focus:outline-none focus:ring-1 focus:ring-[#222] mb-3"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-black text-white rounded px-4 py-3 text-sm font-bold hover:bg-[#222] transition disabled:opacity-50 min-h-[48px]"
            >
              {loading ? '처리 중...' : '매직 링크로 로그인'}
            </button>
          </form>
        )}

        <p className="text-xs text-[#808080] text-center mt-6">
          로그인하면 나만의 고객·약속 데이터를 관리할 수 있습니다.
          <br />데이터는 안전하게 암호화되어 저장됩니다.
        </p>
      </div>
    </div>
  );
}
