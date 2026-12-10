/** Public room names read like Reddit usernames: "Salty Raptor 40" becomes "u/Salty_Raptor_40". */
export function uname(pseudonym: string | null | undefined): string {
  return pseudonym ? `u/${pseudonym.trim().replace(/[\s-]+/g, '_')}` : 'u/…'
}
