export type Identity = 'Helium';

// Local access check for this private letter. This value is part of the public Vite bundle.
const ACCESS_PASSWORD = 'aastu1628';

export function authenticateAccess(password: string): Identity | null {
  return password === ACCESS_PASSWORD ? 'Helium' : null;
}
