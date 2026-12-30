/**
 * MCP Token Doctor — Single Monetization & Site Configuration
 * Edit ONLY this file to activate Google AdSense, affiliate links, and Gumroad banners.
 * All features work with 0 external tracking when IDs are empty.
 */
export const SITE_CONFIG = {
  siteName: "MCP Token Doctor",
  siteUrl: "https://jingikun1521.github.io/mcp-token-doctor",
  contactEmail: "hello@mcptokendoctor.example.com",

  // 1) Google AdSense (set enabled: true and paste ca-pub-XXXX after approval)
  adsense: {
    enabled: false,
    publisherId: "", // e.g. "ca-pub-1234567890123456"
    slots: {
      topBanner: "",
      midInline: "",
      bottomBanner: ""
    }
  },

  // 2) Gumroad Digital Product Banner (pre-built gumroad_n8n_v1)
  gumroad: {
    enabled: true,
    productUrl: "https://gumroad.com/l/ai-lead-triage-n8n-v1", // Replace with live Gumroad URL after 1-time publish
    badgeEn: "SELF-SERVE N8N WORKFLOW",
    badgeKo: "자동발송 n8n 워크플로",
    titleEn: "AI Lead & Support Triage n8n Bundle ($24)",
    titleKo: "AI 리드·CS 자동 분류 n8n 워크플로 번들 ($24)",
    descEn: "Cut manual inbox & CRM sorting to zero. Ready-to-import 15-node n8n JSON + prompt caching guardrails + self-serve setup guide.",
    descKo: "반복 문의·리드 분류를 0원으로 자동화하세요. 즉시 임포트 가능한 15노드 n8n JSON + 프롬프트 비용 가드레일 + 셀프 설치 가이드 포함.",
    ctaEn: "View Bundle ($24) ->",
    ctaKo: "번들 보기 ($24) ->"
  },

  // 3) High-Ticket Recurring Affiliate Cards (set enabled: true & insert your ref URLs)
  affiliates: {
    enabled: true,
    disclosureEn: "Some partner links below may earn a small commission at no extra cost to you.",
    disclosureKo: "아래 파트너 링크에는 제휴 수수료가 포함될 수 있으며, 추가 비용은 발생하지 않습니다.",
    items: [
      {
        id: "vps_n8n",
        tagEn: "SELF-HOST MCP / N8N",
        tagKo: "MCP·n8n 셀프호스팅",
        titleEn: "Low-Cost Cloud VPS for 24/7 Agents",
        titleKo: "24시간 AI 에이전트용 저비용 클라우드 VPS",
        descEn: "Run remote MCP servers & n8n workflows from $4/mo instead of paying $200/mo SaaS tiers.",
        descKo: "월 $200 SaaS 대신 월 $4대 VPS에서 원격 MCP·n8n 워크플로를 무제한 실행하세요.",
        url: "#affiliate-vps-placeholder",
        ctaEn: "Compare Plans",
        ctaKo: "플랜 보기"
      },
      {
        id: "api_router",
        tagEn: "MULTI-MODEL API",
        tagKo: "멀티모델 API 라우터",
        titleEn: "Unified LLM API with Prompt Caching",
        titleKo: "프롬프트 캐싱 지원 통합 LLM API",
        descEn: "Switch between Claude, GPT, and Gemini with one key and track per-project token spend.",
        descKo: "단일 API 키로 Claude·GPT·Gemini를 전환하고 프로젝트별 토큰 지출을 제어하세요.",
        url: "#affiliate-router-placeholder",
        ctaEn: "Check Rates",
        ctaKo: "단가 확인"
      }
    ]
  }
};
