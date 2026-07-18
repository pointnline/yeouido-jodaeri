import Link from 'next/link';

export const metadata = {
  title: '개인정보처리방침 — 여의도 조대리',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between border-b border-[#d4d4d4]">
        <Link href="/" className="text-lg font-extrabold text-[#222]">🍚 여의도 조대리</Link>
      </nav>

      <main className="max-w-3xl mx-auto px-5 pb-20 pt-8">
        <div className="bg-white rounded-lg p-8 border border-[#d4d4d4]">
          <h1 className="text-2xl font-extrabold text-[#191f28] mb-2">개인정보처리방침</h1>
          <p className="text-sm text-[#8b95a1] mb-8">시행일: 2026년 7월 18일</p>

          <Section title="1. 수집하는 정보">
            <p>서비스 이용 시 다음 정보를 수집합니다.</p>
            <ul>
              <li><strong>로그인 이메일</strong> — 구글 OAuth 또는 매직 링크 로그인 시 수집됩니다.</li>
              <li><strong>고객 연락처</strong> — 사용자가 직접 입력하거나 명함 파일로 가져오는 정보입니다.</li>
            </ul>
          </Section>

          <Section title="2. 수집 목적">
            <p>수집한 정보는 오직 서비스 제공을 위해서만 사용합니다. 광고, 마케팅, 제3자 제공에는 사용하지 않습니다.</p>
          </Section>

          <Section title="3. 보관 방법">
            <p>모든 데이터는 <strong>Supabase</strong>에 암호화되어 저장됩니다. 각 사용자의 데이터는 완전히 격리되며, 다른 사용자는 볼 수 없습니다.</p>
          </Section>

          <Section title="4. 제3자 제공">
            <p>수집한 개인정보를 외부에 판매하거나 제공하지 않습니다.</p>
          </Section>

          <Section title="5. 사용자 권리">
            <p>사용자는 언제든지 계정과 데이터를 삭제할 수 있습니다. 탈퇴 시 모든 데이터가 즉시 삭제됩니다.</p>
          </Section>

          <Section title="6. 문의">
            <p>
              개인정보 관련 문의는 아래 이메일로 보내주세요.
              <br />
              <a href="mailto:jun160022@gmail.com" className="text-[#3182f6] hover:underline">jun160022@gmail.com</a>
            </p>
          </Section>

          <div className="mt-8 pt-6 border-t border-[#e5e8eb]">
            <Link href="/" className="text-sm text-[#3182f6] hover:underline">← 홈으로 돌아가기</Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h2 className="text-base font-extrabold text-[#191f28] mb-2">{title}</h2>
      <div className="text-sm text-[#4e5968] leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
        {children}
      </div>
    </div>
  );
}
