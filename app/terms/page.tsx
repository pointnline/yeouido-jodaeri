import Link from 'next/link';

export const metadata = {
  title: '이용약관 — 여의도 조대리',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between border-b border-[#d4d4d4]">
        <Link href="/" className="text-lg font-extrabold text-[#222]">🍚 여의도 조대리</Link>
      </nav>

      <main className="max-w-3xl mx-auto px-5 pb-20 pt-8">
        <div className="bg-white rounded-lg p-8 border border-[#d4d4d4]">
          <h1 className="text-2xl font-extrabold text-[#191f28] mb-2">이용약관</h1>
          <p className="text-sm text-[#8b95a1] mb-8">시행일: 2026년 7월 18일</p>

          <Section title="1. 서비스 소개">
            <p>여의도 조대리는 점심·저녁 밥약과 고객 관계를 관리하는 무료 서비스입니다.</p>
          </Section>

          <Section title="2. 데이터 소유권">
            <p>사용자가 입력한 모든 데이터의 소유권은 사용자 본인에게 있습니다. 서비스는 데이터를 보관하는 수단을 제공할 뿐입니다.</p>
          </Section>

          <Section title="3. 서비스 제공 방식">
            <p>서비스는 <strong>있는 그대로(as-is)</strong> 제공됩니다. 중단, 오류, 데이터 손실에 대해 별도의 보상을 약속하지 않습니다. 중요한 데이터는 별도로 백업해 두시기 바랍니다.</p>
          </Section>

          <Section title="4. 금지 행위">
            <p>다음 행위는 허용되지 않습니다.</p>
            <ul>
              <li>불법적인 목적으로 서비스를 이용하는 행위</li>
              <li>타인의 개인정보를 무단으로 입력하거나 유포하는 행위</li>
              <li>서비스의 정상적인 운영을 방해하는 행위</li>
            </ul>
          </Section>

          <Section title="5. 계정 및 데이터 삭제">
            <p>사용자는 언제든지 탈퇴할 수 있으며, 탈퇴 시 모든 데이터가 삭제됩니다.</p>
          </Section>

          <Section title="6. 약관 변경">
            <p>약관이 변경될 경우 서비스 내 공지로 알립니다. 변경 이후 계속 이용하면 새 약관에 동의한 것으로 봅니다.</p>
          </Section>

          <Section title="7. 문의">
            <p>
              서비스 관련 문의는 아래 이메일로 보내주세요.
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
