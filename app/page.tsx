import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* 네비게이션 */}
      <nav className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
        <span className="text-lg font-extrabold text-[#222]">🍚 여의도 조대리</span>
        <Link
          href="/login"
          className="bg-black text-white rounded px-5 py-2 text-sm font-bold hover:bg-[#222] transition"
        >
          시작하기
        </Link>
      </nav>

      {/* 히어로 */}
      <section className="max-w-5xl mx-auto px-5 pt-16 pb-20 text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold text-[#222] tracking-tight leading-tight">
          비즈니스는 결국,
          <br />
          <span className="text-[#fc5d11]">밥상에서</span> 이뤄진다
        </h1>
        <p className="text-lg text-[#808080] mt-5 max-w-xl mx-auto leading-relaxed">
          여의도의 핵심은 점심과 저녁 그리고 골프.
          <br />
          구글 캘린더 연동, 만남 대시보드, 관리 주기 알림까지.
        </p>
        <div className="flex items-center justify-center gap-3 mt-8">
          <Link
            href="/login"
            className="bg-black text-white rounded px-7 py-3 text-base font-bold hover:bg-[#222] transition"
          >
            무료로 시작하기
          </Link>
        </div>
      </section>

      {/* 기능 카드 */}
      <section className="max-w-5xl mx-auto px-5 pb-20">
        <div className="grid md:grid-cols-3 gap-4">
          <FeatureCard
            emoji="📅"
            title="주간 보드"
            desc="월~일 점심·저녁·골프 슬롯에 약속을 배치하고, 빈 슬롯을 한눈에 확인하세요."
          />
          <FeatureCard
            emoji="📊"
            title="만남 대시보드"
            desc="회사별·고객별 만남 횟수를 자동 집계합니다. 전체/올해/90일 기간 필터 지원."
          />
          <FeatureCard
            emoji="🔗"
            title="구글 캘린더 연동"
            desc="비공개 iCal 주소만 입력하면 점심·저녁 일정이 자동으로 동기화됩니다."
          />
          <FeatureCard
            emoji="👥"
            title="고객 관리"
            desc="리멤버 명함 가져오기, 관리 주기 설정, 마지막 식사일 자동 추적."
          />
          <FeatureCard
            emoji="⏰"
            title="관리 알림"
            desc="설정한 주기를 넘긴 고객을 자동으로 표시. 놓치는 관계가 없도록."
          />
          <FeatureCard
            emoji="🔒"
            title="내 데이터는 내 것"
            desc="모든 데이터는 사용자별로 완전히 격리됩니다. 다른 사람은 볼 수 없습니다."
          />
        </div>
      </section>

      {/* 푸터 */}
      <footer className="border-t border-[#d4d4d4] py-8 text-center text-sm text-[#808080]">
        <p>&copy; 여의도 조대리</p>
        <div className="flex items-center justify-center gap-4 mt-2">
          <Link href="/privacy" className="hover:text-[#fc5d11] transition">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-[#fc5d11] transition">이용약관</Link>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ emoji, title, desc }: { emoji: string; title: string; desc: string }) {
  return (
    <div className="bg-white rounded-lg p-6 border border-[#d4d4d4]">
      <div className="text-3xl mb-3">{emoji}</div>
      <h3 className="text-base font-extrabold text-[#222] mb-2">{title}</h3>
      <p className="text-sm text-[#808080] leading-relaxed">{desc}</p>
    </div>
  );
}
