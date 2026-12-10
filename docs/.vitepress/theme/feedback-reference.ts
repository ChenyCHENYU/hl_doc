const articlePath = /^\/(?:pets\/\d+|quests\/[a-z\d-]+|advanced\/[a-z\d-]+|guide\/(?:library\/(?:lib|bd)-\d+|topics\/[a-z\d-]+|cards\/[a-z\d-]+|titles|wugong)|museum\/?|items(?:\/shops|\/)?|maps(?:\/atlas|\/)?|monsters(?:\/archive-2016|\/)?)$/;

export function normalizeFeedbackReference(value: string) {
  if (value.length > 320 || /[\s\\?\p{Cc}]/u.test(value)) return null;
  const [rawPath, fragment = "", ...rest] = value.split("#");
  const path = rawPath.replace(/\.html$/, "");
  if (rest.length || !articlePath.test(path)) return null;
  return fragment ? `${path}#${fragment}` : path;
}

export function feedbackLink(path: string, hash: string) {
  const reference = normalizeFeedbackReference(path + hash) ?? normalizeFeedbackReference(path);
  return reference ? `/community/guestbook?${new URLSearchParams({ ref: reference })}#report-template` : null;
}

export function feedbackTemplate(reference: string) {
  return [reference ? `条目位置：${reference}` : "条目位置：", "区服和客户端版本：", "核对日期：", "页面写的是：", "实测或原件写的是：", "资料出处（选填）："].join("\n");
}
