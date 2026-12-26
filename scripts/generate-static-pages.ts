import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { UI_LABELS } from '../src/translations';

type Lang = 'vi' | 'en';

// Mirrors the SEO map in index.html's pre-hydration script (kept in sync manually
// since this runs in Node against the built HTML, not in the browser).
const DOMAIN = 'https://cvfit.pro';
const ASSETS = 'https://data.cvfit.pro';

type RouteSeo = {
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  kwVi: string;
  kwEn: string;
};

const SEO: Record<string, RouteSeo> = {
  '/': {
    titleVi: 'cvFit - Phân Tích CV & So Khớp JD Bằng AI | Kiểm Tra ATS Miễn Phí',
    titleEn: 'cvFit - AI CV Analyzer & ATS Resume Checker | Match CV to Jobs Free',
    descVi: 'Tải CV lên, so sánh với JD bất kỳ. Nhận điểm tương thích ATS, phân tích kỹ năng còn thiếu, gợi ý tối ưu CV và điểm mức độ phù hợp CV–JD. Miễn phí 5 lượt mỗi tháng.',
    descEn: 'Upload your CV, compare with any JD. Get ATS compatibility score, skill gap analysis, CV optimization tips & a CV–JD match score. 5 free analyses a month.',
    kwVi: 'phân tích CV, tối ưu CV, so sánh CV với JD, kiểm tra CV ATS, cvfit, công cụ so sánh CV, cải thiện CV cho ATS, AI phân tích CV',
    kwEn: 'CV analysis, CV optimization, CV vs JD comparison, ATS resume checker, AI CV analyzer, cvfit, resume scanner, ATS score, skill gap',
  },
  '/privacy': {
    titleVi: 'Chính Sách Bảo Mật | cvFit - Công Cụ Phân Tích CV',
    titleEn: 'Privacy Policy | cvFit - AI CV Analysis Tool',
    descVi: 'Chính sách bảo mật của cvFit — cách chúng tôi thu thập, sử dụng và bảo vệ dữ liệu cá nhân của bạn khi dùng công cụ phân tích CV.',
    descEn: 'cvFit Privacy Policy — how we collect, use and protect your personal data when using our AI CV analysis tool.',
    kwVi: 'chính sách bảo mật cvfit, bảo mật dữ liệu CV',
    kwEn: 'privacy policy cvfit, CV data privacy, data protection cvfit',
  },
  '/terms': {
    titleVi: 'Điều Khoản Dịch Vụ | cvFit - Công Cụ Phân Tích CV',
    titleEn: 'Terms of Service | cvFit - AI CV Analysis Tool',
    descVi: 'Điều khoản dịch vụ của cvFit — quy định sử dụng công cụ phân tích CV và so khớp JD bằng AI.',
    descEn: 'cvFit Terms of Service — rules for using our AI-powered CV analysis and JD matching tool.',
    kwVi: 'điều khoản dịch vụ cvfit, terms of service cvfit',
    kwEn: 'terms of service cvfit, terms and conditions cvfit',
  },
  '/support': {
    titleVi: 'Ủng Hộ Phát Triển | cvFit',
    titleEn: 'Support cvFit Development | cvFit',
    descVi: 'Ủng hộ cvFit phát triển — hỗ trợ tài chính để duy trì và phát triển công cụ phân tích CV miễn phí cho cộng đồng.',
    descEn: 'Support cvFit development — contribute financially to maintain and grow our free community CV analysis tool.',
    kwVi: 'ủng hộ cvfit, hỗ trợ phát triển cvfit, donate cvfit',
    kwEn: 'support cvfit development, donate cvfit, contribute cvfit',
  },
  '/upgrade': {
    titleVi: 'Nâng Cấp cvFit Pro | Mở Khóa Phân Tích CV Không Giới Hạn',
    titleEn: 'Upgrade to cvFit Pro | Unlimited CV Analysis & Premium Features',
    descVi: 'Nâng cấp lên cvFit Pro để mở khóa giới hạn phân tích CV, lưu trữ JD, xuất báo cáo và nhiều tính năng cao cấp.',
    descEn: 'Upgrade to cvFit Pro to unlock unlimited CV analyses, JD storage, report export, and premium features.',
    kwVi: 'nâng cấp cvfit pro, cvfit pro, mở khóa giới hạn cv, phân tích CV không giới hạn',
    kwEn: 'upgrade cvfit pro, cvfit pro, unlock CV limits, unlimited CV analysis',
  },
  '/about': {
    titleVi: 'Về Chúng Tôi | cvFit - Đội Ngũ & Sứ Mệnh',
    titleEn: 'About Us | cvFit - Team & Mission',
    descVi: 'Tìm hiểu về đội ngũ phát triển cvFit — công cụ phân tích CV và so khớp JD miễn phí dành cho người Việt. Sứ mệnh giúp mọi ứng viên có CV chuẩn ATS.',
    descEn: 'Learn about the cvFit team — a free CV analysis & JD matching tool for everyone. Our mission: help every candidate build an ATS-ready CV.',
    kwVi: 'về cvfit, đội ngũ cvfit, công cụ phân tích CV, sứ mệnh cvfit',
    kwEn: 'about cvfit, cvfit team, CV analysis tool, cvfit mission',
  },
};

const ROUTE_BREADCRUMB_NAME: Record<string, { vi: string; en: string }> = {
  '/privacy': { vi: 'Chính sách bảo mật', en: 'Privacy Policy' },
  '/terms': { vi: 'Điều khoản dịch vụ', en: 'Terms of Service' },
  '/support': { vi: 'Ủng hộ phát triển', en: 'Support' },
  '/upgrade': { vi: 'Nâng cấp Pro', en: 'Upgrade' },
  '/about': { vi: 'Về chúng tôi', en: 'About' },
};

const FAQ_VI = [
  { q: 'Dữ liệu của tôi có được bảo mật không?', a: 'Chúng tôi hiểu rằng CV chứa nhiều thông tin cá nhân nhạy cảm. Dữ liệu được mã hóa khi truyền qua HTTPS/TLS. Tệp tải lên tạm thời được xóa sau khi trích xuất xong. Lịch sử phân tích của gói Miễn phí tự động xóa sau 7 ngày; với gói trả phí, lịch sử được giữ cho đến khi bạn tự xóa hoặc xóa tài khoản. Chúng tôi không bán dữ liệu và chỉ chia sẻ với các nhà cung cấp cần thiết để vận hành dịch vụ, như nêu trong Chính sách bảo mật.' },
  { q: 'Hệ thống hỗ trợ những định dạng file nào?', a: 'Công cụ hỗ trợ PDF (.pdf), Word (.docx) và file hình ảnh (JPG, PNG). Khuyến khích dùng PDF để AI phân tích chính xác nhất về bố cục và khả năng đọc của ATS.' },
  { q: 'Làm sao để biết CV của tôi đã chuẩn ATS chưa?', a: 'Sau khi quét, hệ thống sẽ trả về Báo cáo ATS chi tiết. CV được coi là chuẩn ATS khi đạt Matching Score trên 80%, không chứa yếu tố gây nhiễu Robot, và chứa đầy đủ từ khóa quan trọng từ JD.' },
  { q: 'Tôi có thể sử dụng công cụ này miễn phí không?', a: 'Có. Tài khoản miễn phí có 5 lượt phân tích mỗi tháng, mỗi lượt một CV. Muốn tải CV đã tối ưu thì nâng lên gói Pro.' },
  { q: 'Điểm Matching Score có đảm bảo nhận được lịch phỏng vấn?', a: 'Matching Score cao giúp CV của bạn vượt qua các bộ lọc tự động và gây ấn tượng mạnh với nhà tuyển dụng. Tuy nhiên, việc nhận được lời mời phỏng vấn còn phụ thuộc vào thái độ và cách bạn thể hiện. Công cụ của chúng tôi đóng vai trò trợ lý đắc lực để đảm bảo hồ sơ của bạn luôn ở trạng thái hoàn hảo nhất.' },
];

const FAQ_EN = [
  { q: 'Is my data secure?', a: 'We understand that CVs contain sensitive personal information. Data is encrypted in transit over HTTPS/TLS. Temporary uploads are deleted after text extraction. Free-plan analysis history is deleted automatically after 7 days; on paid plans it is kept until you delete it or delete your account. We do not sell your data and share it only with the service providers needed to run the service, as listed in our Privacy Policy.' },
  { q: 'What file formats are supported?', a: 'PDF (.pdf), Word (.docx), and images (JPG, PNG). We recommend PDF for the most accurate layout and ATS readability analysis.' },
  { q: 'How do I know if my CV is ATS-ready?', a: "After scanning, you'll receive a detailed ATS Report. Your CV is ATS-ready when it scores above 80%, contains no robot-confusing elements, and includes all key JD keywords." },
  { q: 'Can I use this tool for free?', a: 'Yes. A free account includes 5 analyses a month, one CV per analysis. To download the optimized CV, upgrade to Pro.' },
  { q: 'Does a high Matching Score guarantee an interview?', a: 'A high Matching Score helps your CV pass automated filters and impress recruiters. However, getting an interview also depends on your attitude and presentation. Our tool ensures your profile is always in its best shape.' },
];

const HOWTO_STEPS_VI = [
  { name: 'Tải CV lên', text: 'Upload hồ sơ của bạn dưới dạng PDF hoặc Word.' },
  { name: 'Dán JD', text: 'Sao chép nội dung tuyển dụng từ công ty bạn muốn ứng tuyển.' },
  { name: 'AI Phân tích', text: 'Hệ thống so sánh hơn 50 tiêu chí giữa hồ sơ và yêu cầu.' },
  { name: 'Nhận báo cáo', text: 'Nhận kết quả đánh giá chi tiết và hướng dẫn tối ưu ngay lập tức.' },
];

const HOWTO_STEPS_EN = [
  { name: 'Upload CV', text: 'Upload your profile in PDF or Word format.' },
  { name: 'Paste JD', text: 'Copy the job description from the company you want to apply to.' },
  { name: 'AI Analysis', text: 'System compares over 50 criteria between your CV and the requirements.' },
  { name: 'Get Report', text: 'Receive detailed evaluation results and optimization guidance instantly.' },
];

function buildSchemaGraph(subPath: string, lang: 'vi' | 'en', desc: string) {
  const canonical = `${DOMAIN}/${lang}${subPath === '/' ? '/' : subPath}`;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'SoftwareApplication',
      name: 'cvFit',
      description: desc,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: DOMAIN,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: lang === 'vi' ? 'VND' : 'USD',
      },
    },
    {
      '@type': 'Organization',
      name: 'cvFit',
      url: DOMAIN,
      logo: `${ASSETS}/android-chrome-192x192.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${DOMAIN}/#website`,
      name: 'cvFit',
      url: DOMAIN,
      inLanguage: lang === 'vi' ? 'vi-VN' : 'en-US',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: lang === 'vi' ? 'Trang chủ' : 'Home', item: `${DOMAIN}/${lang}` },
      ],
    },
  ];

  const breadcrumbNames = ROUTE_BREADCRUMB_NAME[subPath];
  if (breadcrumbNames) {
    (graph[3].itemListElement as unknown[]).push({
      '@type': 'ListItem',
      position: 2,
      name: lang === 'vi' ? breadcrumbNames.vi : breadcrumbNames.en,
      item: canonical,
    });
  }

  if (subPath === '/') {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: (lang === 'vi' ? FAQ_VI : FAQ_EN).map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    });

    const steps = lang === 'vi' ? HOWTO_STEPS_VI : HOWTO_STEPS_EN;
    graph.push({
      '@type': 'HowTo',
      name: lang === 'vi' ? 'Cách sử dụng cvFit để phân tích CV' : 'How to use cvFit for CV analysis',
      description: lang === 'vi'
        ? '4 bước đơn giản để phân tích và tối ưu CV của bạn với AI.'
        : '4 simple steps to analyze and optimize your CV with AI.',
      step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

// Public body content for first paint and non-JS crawlers. Keep this visible
// until React replaces #root. Page components pull in Supabase/Sentry/GA4 init
// code that isn't safe to run outside Vite, so render shared translations here.
const SUPPORT_COPY: Record<Lang, { title: string; heroDesc: string; features: { title: string; desc: string }[] }> = {
  vi: {
    title: 'Hỗ Trợ Phát Triển',
    heroDesc: 'Nếu bạn thấy trang web hữu ích, hãy ủng hộ để chúng tôi có thêm động lực phát triển các tính năng mới tuyệt vời hơn.',
    features: [
      { title: 'Tính năng mới', desc: 'Nghiên cứu và triển khai các công cụ AI hỗ trợ tìm việc hiện đại nhất.' },
      { title: 'Duy trì hệ thống', desc: 'Đảm bảo trang web luôn hoạt động ổn định, nhanh chóng và bảo mật.' },
      { title: 'Trải nghiệm tốt hơn', desc: 'Cải thiện giao diện và tối ưu hóa trải nghiệm cho hàng ngàn người dùng.' },
    ],
  },
  en: {
    title: 'Support Development',
    heroDesc: 'If you find this website helpful, please support us to have more motivation to develop even better features.',
    features: [
      { title: 'New Features', desc: 'Research and deploy the most modern AI tools for job searching.' },
      { title: 'System Maintenance', desc: 'Ensuring the website runs stably, quickly, and securely.' },
      { title: 'Better Experience', desc: 'Improving the interface and optimizing the experience for thousands of users.' },
    ],
  },
};

const HOME_PURPOSE: Record<Lang, {
  purposeTitle: string;
  purposeBody: string;
  audience: string;
  noLogin: string;
  howTitle: string;
  faqTitle: string;
}> = {
  vi: {
    purposeTitle: 'cvFit là gì?',
    purposeBody:
      'cvFit (cvfit.pro) là ứng dụng web giúp người tìm việc kiểm tra mức độ phù hợp giữa CV của mình và một bản mô tả công việc (JD) cụ thể. Bạn tải CV lên (PDF, Word hoặc ảnh) và dán JD vào, hệ thống dùng AI để chấm điểm tương thích ATS, chỉ ra kỹ năng và từ khóa còn thiếu, gợi ý cách viết lại từng phần, và tạo bản CV đã tối ưu để bạn tải về.',
    audience:
      'Sản phẩm dành cho ứng viên đang ứng tuyển, sinh viên mới ra trường, người chuyển ngành, và nhà tuyển dụng muốn sàng lọc hồ sơ nhanh hơn.',
    noLogin:
      'Bạn có thể xem toàn bộ thông tin về sản phẩm, tính năng, bảng giá, chính sách bảo mật và điều khoản dịch vụ mà không cần đăng nhập. Tài khoản Google chỉ cần khi bạn muốn chạy phân tích và lưu lịch sử kết quả.',
    howTitle: 'Cách hoạt động',
    faqTitle: 'Câu hỏi thường gặp',
  },
  en: {
    purposeTitle: 'What is cvFit?',
    purposeBody:
      'cvFit (cvfit.pro) is a web application that helps job seekers measure how well their CV matches a specific job description. You upload a CV (PDF, Word or image) and paste in the job description; the app uses AI to score ATS compatibility, highlight missing skills and keywords, suggest section-by-section rewrites, and generate an optimised CV you can download.',
    audience:
      'It is built for candidates applying to jobs, new graduates, career changers, and recruiters who want to screen applications faster.',
    noLogin:
      'You can browse everything about the product — features, pricing, privacy policy and terms of service — without signing in. A Google account is only required when you want to run an analysis and save your result history.',
    howTitle: 'How it works',
    faqTitle: 'Frequently asked questions',
  },
};

// Cloudflare's Email Address Obfuscation (Scrape Shield) rewrites every email
// address in the HTML it serves into a /cdn-cgi/l/email-protection link that only
// JS can decode. Agents that don't run JS — including Google's OAuth brand
// verification crawler — then read "[email protected]" instead of our contact
// address, so the privacy policy reads as having no way to reach us. These markers
// opt the wrapped region out of that rewrite.
// https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/
function emailOff(html: string): string {
  return `<!--email_off-->${html}<!--/email_off-->`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderNav(lang: Lang): string {
  const t = UI_LABELS[lang];
  const p = `/${lang}`;
  const links = [
    { href: `${p}/`, label: lang === 'vi' ? 'Trang chủ' : 'Home' },
    { href: `${p}/about`, label: t.aboutPageTitle },
    { href: `${p}/upgrade`, label: t.upgradePageTitle },
    { href: `${p}/privacy`, label: t.footerPrivacyPolicy },
    { href: `${p}/terms`, label: t.footerTermsOfService },
    { href: `${p}/support`, label: t.supportPageTitle },
  ];
  const items = links.map((l) => `<a href="${l.href}">${escapeHtml(l.label)}</a>`).join('');
  return `<nav aria-label="primary">${items}</nav>`;
}

function renderFooterLinks(lang: Lang): string {
  const t = UI_LABELS[lang];
  const p = `/${lang}`;
  return `<footer>
    <a href="${p}/privacy">${escapeHtml(t.footerPrivacyPolicy)}</a>
    <a href="${p}/terms">${escapeHtml(t.footerTermsOfService)}</a>
    <a href="${p}/about">${escapeHtml(t.aboutPageTitle)}</a>
    <a href="${p}/support">${escapeHtml(t.supportPageTitle)}</a>
    <a href="https://blog.cvfit.pro" target="_blank" rel="noopener noreferrer">Blog</a>
    <a href="https://www.facebook.com/Cvfitpro" target="_blank" rel="noopener noreferrer">Facebook</a>
    <a href="https://www.linkedin.com/company/cvfitpro/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
  </footer>`;
}

function renderRouteContent(subPath: string, lang: Lang): string {
  const t = UI_LABELS[lang];
  const e = escapeHtml;

  if (subPath === '/') {
    const features = [1, 2, 3, 4].map((n) => {
      const title = t[`feature${n}Title` as keyof typeof t] as string;
      const desc = t[`feature${n}Desc` as keyof typeof t] as string;
      return `<li><strong>${e(title)}</strong>: ${e(desc)}</li>`;
    }).join('');
    const steps = (lang === 'vi' ? HOWTO_STEPS_VI : HOWTO_STEPS_EN)
      .map((st) => `<li><strong>${e(st.name)}</strong>: ${e(st.text)}</li>`)
      .join('');
    const faq = (lang === 'vi' ? FAQ_VI : FAQ_EN)
      .map((f) => `<li><strong>${e(f.q)}</strong> ${e(f.a)}</li>`)
      .join('');
    const c = HOME_PURPOSE[lang];
    return `<h1>${e(t.heroTitle)} cvFit</h1>
      <p>${e(t.heroDesc)}</p>
      <h2>${e(c.purposeTitle)}</h2>
      <p>${e(c.purposeBody)}</p>
      <p>${e(c.audience)}</p>
      <p>${e(c.noLogin)}</p>
      <h2>${e(c.howTitle)}</h2>
      <ol>${steps}</ol>
      <h2>${e(t.whyTitle)}</h2>
      <ul>${features}</ul>
      <h2>${e(c.faqTitle)}</h2>
      <ul>${faq}</ul>`;
  }

  if (subPath === '/about') {
    return `<h1>${e(t.aboutHeroTitle)}</h1>
      <p>${e(t.aboutHeroSub)}</p>
      <h2>${e(t.aboutMissionTitle)}</h2><p>${e(t.aboutMissionBody)}</p>
      <h2>${e(t.aboutStoryTitle)}</h2><p>${e(t.aboutStoryBody)}</p>
      <h2>${e(t.aboutTechTitle)}</h2><p>${e(t.aboutTechBody)}</p>
      <h2>${e(t.aboutTeamTitle)}</h2><p>${e(t.aboutTeamBody)}</p>
      <h2>${e(t.aboutContactTitle)}</h2><p>${e(t.aboutContactBody)}</p>`;
  }

  if (subPath === '/privacy') {
    return `<h1>${e(t.privacyPolicyPageTitle)}</h1>
      <p>${e(t.privacyHeroSubtitle)}</p>
      <h2>${e(t.privacyS1Title)}</h2><p>${e(t.privacyS1Intro)}</p>
      <ul><li>${e(t.privacyS1Item1)}</li><li>${e(t.privacyS1Item2)}</li><li>${e(t.privacyS1Item3)}</li><li>${e(t.privacyS1Item4)}</li><li>${e(t.privacyS1Item5)}</li><li>${e(t.privacyS1Item6)}</li></ul>
      <h2>${e(t.privacyS2Title)}</h2><p>${e(t.privacyS2Intro)}</p>
      <ul><li>${e(t.privacyS2Item1)}</li><li>${e(t.privacyS2Item2)}</li><li>${e(t.privacyS2Item3)}</li><li>${e(t.privacyS2Item4)}</li></ul>
      <p>${e(t.privacyS2Note)}</p>
      <h2>${e(t.privacyS3Title)}</h2><p>${e(t.privacyS3Body)}</p>
      <h2>${e(t.privacyS4Title)}</h2><p>${e(t.privacyS4Intro)}</p>
      <ul><li>${e(t.privacyS4Ga4)}</li><li>${e(t.privacyS4Vercel)}</li><li>${e(t.privacyS4Ahrefs)}</li><li>${e(t.privacyS4Cloudflare)}</li></ul>
      <h2>${e(t.privacyS5Title)}</h2><p>${e(t.privacyS5Body)}</p>
      <h2>${e(t.privacyS6Title)}</h2><p>${e(t.privacyS6Intro)}</p>
      <ul><li>${e(t.privacyS6Scope1)}</li><li>${e(t.privacyS6Scope2)}</li><li>${e(t.privacyS6Scope3)}</li></ul>
      <p>${e(t.privacyS6Note)}</p>
      <p>${e(t.privacyS6LimitedUse)} <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a></p>
      <h2>${e(t.privacyS7Title)}</h2><p>${e(t.privacyS7Intro)}</p>
      <ul><li>${e(t.privacyS7Item1)}</li><li>${e(t.privacyS7Item2)}</li><li>${e(t.privacyS7Item3)}</li><li>${e(t.privacyS7Item4)}</li><li>${e(t.privacyS7Item5)}</li><li>${e(t.privacyS7Item6)}</li><li>${e(t.privacyS7Item7)}</li><li>${e(t.privacyS7Item8)}</li><li>${e(t.privacyS7Item9)}</li><li>${e(t.privacyS7Item10)}</li></ul>
      <p>${e(t.privacyS7Note)}</p>
      <h2>${e(t.privacyS8Title)}</h2>
      <ul><li>${e(t.privacyS8Item1)}</li><li>${e(t.privacyS8Item2)}</li><li>${e(t.privacyS8Item3)}</li><li>${e(t.privacyS8Item4)}</li><li>${emailOff(e(t.privacyS8Item5))}</li></ul>
      <p>${emailOff(e(t.privacyS8Delete))}</p>
      <h2>${e(t.privacyS9Title)}</h2><p>${e(t.privacyS9Body)}</p>
      <h2>${e(t.privacyS10Title)}</h2><p>${e(t.privacyS10Body)}</p>
      <h2>${e(t.privacyS11Title)}</h2><p>${e(t.privacyS11Body)}</p>
      <h2>${e(t.privacyS12Title)}</h2><p>${emailOff(`${e(t.privacyS12Body)} <a href="mailto:admin@cvfit.pro">admin@cvfit.pro</a>`)}</p>
      <p>${e(t.privacyLastUpdated)}</p>`;
  }

  if (subPath === '/terms') {
    return `<h1>${e(t.termsPageTitle)}</h1>
      <p>${e(t.termsHeroSubtitle)}</p>
      <h2>${e(t.termsS1Title)}</h2><p>${e(t.termsS1Body)}</p>
      <h2>${e(t.termsS2Title)}</h2><p>${e(t.termsS2Intro)}</p>
      <ul><li>${e(t.termsS2Item1)}</li><li>${e(t.termsS2Item2)}</li><li>${e(t.termsS2Item3)}</li></ul>
      <h2>${e(t.termsS3Title)}</h2><p>${e(t.termsS3Body)}</p>
      <h2>${e(t.termsS4Title)}</h2><p>${e(t.termsS4Body)}</p>
      <p>${e(t.termsLastUpdated)}</p>`;
  }

  if (subPath === '/support') {
    const c = SUPPORT_COPY[lang];
    const features = c.features.map((f) => `<li><strong>${e(f.title)}</strong>: ${e(f.desc)}</li>`).join('');
    return `<h1>${e(c.title)}</h1><p>${e(c.heroDesc)}</p><ul>${features}</ul>`;
  }

  if (subPath === '/upgrade') {
    return `<h1>${e(t.upgradePageTitle)}</h1><p>${e(t.upgradePageDesc)}</p>`;
  }

  return '';
}

function renderPage(template: string, subPath: string, lang: 'vi' | 'en'): string {
  const $ = cheerio.load(template);
  const route = SEO[subPath];
  const title = lang === 'vi' ? route.titleVi : route.titleEn;
  const desc = lang === 'vi' ? route.descVi : route.descEn;
  const kw = lang === 'vi' ? route.kwVi : route.kwEn;
  const canonical = `${DOMAIN}/${lang}${subPath === '/' ? '/' : subPath}`;

  $('html').attr('lang', lang);
  $('title').text(title);

  const setMeta = (selector: string, content: string) => {
    $(selector).attr('content', content);
  };

  setMeta('meta[name="description"]', desc);
  setMeta('meta[name="keywords"]', kw);
  setMeta('meta[name="robots"]', 'index, follow');
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', desc);
  setMeta('meta[property="og:url"]', canonical);
  setMeta('meta[property="og:locale"]', lang === 'vi' ? 'vi_VN' : 'en_US');
  setMeta('meta[name="twitter:title"]', title);
  setMeta('meta[name="twitter:description"]', desc);
  setMeta('meta[name="twitter:url"]', canonical);

  $('link[rel="canonical"]').attr('href', canonical);

  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const hl = $(el).attr('hreflang');
    const subForHreflang = subPath === '/' ? '/' : subPath;
    if (hl === 'vi') $(el).attr('href', `${DOMAIN}/vi${subForHreflang}`);
    else if (hl === 'en') $(el).attr('href', `${DOMAIN}/en${subForHreflang}`);
    else if (hl === 'x-default') $(el).attr('href', `${DOMAIN}/vi${subForHreflang}`);
  });

  $('script[type="application/ld+json"]').text(JSON.stringify(buildSchemaGraph(subPath, lang, desc), null, 2));

  // Shared first-paint content for visitors and non-JS crawlers; React replaces
  // this subtree on its first commit. Never hide it before the app is ready.
  const bodyHtml = `<div id="seo-static">${renderNav(lang)}<main>${renderRouteContent(subPath, lang)}</main>${renderFooterLinks(lang)}</div>`;
  $('#root').html(bodyHtml);

  return $.html();
}

function main() {
  const distDir = path.join(process.cwd(), 'dist');
  const templatePath = path.join(distDir, 'index.html');

  if (!fs.existsSync(templatePath)) {
    console.error(`[generate-static-pages] ${templatePath} not found — run "vite build" first.`);
    process.exit(1);
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const routes = Object.keys(SEO);
  const langs: Array<'vi' | 'en'> = ['vi', 'en'];

  for (const subPath of routes) {
    for (const lang of langs) {
      const html = renderPage(template, subPath, lang);
      const outDir = subPath === '/' ? path.join(distDir, lang) : path.join(distDir, lang, subPath);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), html);
      console.log(`[generate-static-pages] wrote ${path.relative(distDir, outDir)}/index.html`);
    }
  }

  // dist/index.html is the SPA fallback every unprefixed URL rewrites to. Left as
  // the raw Vite output it ships an empty <div id="root">, so any agent that lands
  // there without running JS sees zero content. Give it the Vietnamese home render.
  fs.writeFileSync(templatePath, renderPage(template, '/', 'vi'));
  console.log('[generate-static-pages] wrote index.html (SPA fallback, vi home)');
}

main();
