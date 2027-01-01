import { APP_NAME, EMAIL_COLORS as C, PRICING_URL } from "@/constants";
import { emailLayout, emailLinks } from "@/lib/email/layout";
import { escapeHtml } from "@/lib/notifications/telegram-message";

const TITLE = "you're out of capy credits";
const STILL_WORKS =
  "your buckets, items and reminders keep working. only chatting with capy stops until you have credits again.";
const HOW = "to get more, open heycapy in your browser and go to tweaks → capy → credits.";
const PHONE =
  "using the phone app? credits can't be bought there, because of the app stores' rules and fees. once you buy them on the web, they work in the app too.";

export function buildOutOfCreditsEmail(appUrl: string): {
  subject: string;
  text: string;
  html: string;
} {
  const links = [
    { label: "open heycapy", url: appUrl },
    { label: "see prices", url: PRICING_URL },
  ];

  const text = [
    TITLE,
    "",
    STILL_WORKS,
    "",
    HOW,
    ...links.map(({ label, url }) => `${label}: ${url}`),
    "",
    PHONE,
  ].join("\n");

  const html = emailLayout({
    label: "credits",
    preheader: STILL_WORKS,
    body: `<p style="margin:0;font-size:15px;font-weight:700;color:${C.text};">${escapeHtml(TITLE)}</p>
              <p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:${C.text};">${escapeHtml(STILL_WORKS)}</p>
              <p style="margin:8px 0 0;font-size:13px;line-height:1.6;color:${C.text};">${escapeHtml(HOW)}</p>
              ${emailLinks(links)}
              <p style="margin:14px 0 0;padding-top:18px;border-top:1px solid ${C.border};font-size:12px;line-height:1.6;color:${C.muted};">${escapeHtml(PHONE)}</p>`,
  });

  return { subject: `[${APP_NAME}] ${TITLE}`, text, html };
}
