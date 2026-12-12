/** The claims of a JWT, without checking its signature: tests only. */
export function jwtDecode(token: string): { exp: number; sid?: string; id: number } {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'))
}
