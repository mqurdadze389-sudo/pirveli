import { siteConfig } from "@/config/site";

/** Minimal, inline-styled HTML that renders well in most mail clients. */
function layout(title: string, body: string, cta?: { href: string; label: string }) {
  const button = cta
    ? `<p style="margin:28px 0"><a href="${cta.href}" style="background:#171717;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${cta.label}</a></p>
       <p style="font-size:12px;color:#737373">ან დააკოპირე ბმული: <br><span style="word-break:break-all">${cta.href}</span></p>`
    : "";
  return `<!doctype html><html lang="ka"><body style="margin:0;background:#f5f5f5;font-family:Arial,sans-serif">
  <div style="max-width:520px;margin:32px auto;background:#fff;border-radius:12px;padding:32px;color:#171717">
    <p style="font-weight:600;font-size:18px;margin:0 0 24px">${siteConfig.name}</p>
    <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>
    <div style="font-size:15px;line-height:1.6">${body}</div>
    ${button}
  </div></body></html>`;
}

export function verifyEmailTemplate(name: string, link: string) {
  const subject = `დაადასტურე ელფოსტა — ${siteConfig.name}`;
  return {
    subject,
    html: layout(
      `გამარჯობა, ${escapeHtml(name)}!`,
      "მადლობა რეგისტრაციისთვის. ანგარიშის გასააქტიურებლად დაადასტურე ელფოსტა. ბმული მოქმედებს 24 საათის განმავლობაში.",
      { href: link, label: "ელფოსტის დადასტურება" },
    ),
    text: `გამარჯობა, ${name}!\n\nდაადასტურე ელფოსტა ამ ბმულით (მოქმედებს 24 სთ):\n${link}`,
  };
}

export function resetPasswordTemplate(name: string, link: string) {
  const subject = `პაროლის აღდგენა — ${siteConfig.name}`;
  return {
    subject,
    html: layout(
      "პაროლის აღდგენა",
      `${escapeHtml(name)}, მივიღეთ მოთხოვნა პაროლის შესაცვლელად. ბმული მოქმედებს 1 საათის განმავლობაში. თუ ეს შენ არ იყავი, უბრალოდ უგულებელყავი ეს წერილი.`,
      { href: link, label: "ახალი პაროლის დაყენება" },
    ),
    text: `პაროლის შესაცვლელად გადადი ბმულზე (მოქმედებს 1 სთ):\n${link}\n\nთუ ეს შენ არ იყავი, უგულებელყავი ეს წერილი.`,
  };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
