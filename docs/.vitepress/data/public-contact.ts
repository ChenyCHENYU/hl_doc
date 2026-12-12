// 仅填写当事人同意公开的联系方式。入群链接使用群管理提供的公开邀请。
export interface PublicContact {
  qq?: string;
  group?: { name: string; number?: string; inviteUrl?: string };
}

export function qqGroupInvite(contact: PublicContact | undefined) {
  const value = contact?.group?.inviteUrl;
  if (!value) return undefined;
  try {
    const address = new URL(value);
    if (address.protocol === "https:" && !address.username && !address.password && !address.port &&
      ["qm.qq.com", "qun.qq.com"].includes(address.hostname)) return address.href;
  } catch {
    // 配置错误时仍显示群名与群号。
  }
  return undefined;
}
