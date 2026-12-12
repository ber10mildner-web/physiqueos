/**
 * "Freunde einladen": every user has a short code; the link visely.de/e/<code>
 * leads to the sign-up with source "freunde" and campaign "r-<code>" (the same
 * columns as the source tracking), so the inviter can see how many joined.
 */
export const REFERRAL_SOURCE = "freunde";
export const REFERRAL_CODE_RE = /^[a-z0-9]{6,12}$/;

export const referralCampaign = (code: string) => `r-${code}`;

export function inviteUrl(origin: string, code: string) {
  return `${origin.replace(/\/$/, "").replace("://www.", "://")}/e/${code}`;
}

/** Where the invite link sends a visitor: the sign-up page, counted as a visit from "freunde". */
export function invitePath(code: string) {
  const c = code.trim().toLowerCase();
  if (!REFERRAL_CODE_RE.test(c)) return "/login";
  return `/login?utm_source=${REFERRAL_SOURCE}&utm_campaign=${referralCampaign(c)}`;
}
