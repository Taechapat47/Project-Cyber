/**
 * TOTP-like MFA Simulation
 * Generates time-based 6-digit codes that rotate every 30 seconds.
 * This is a simulation for demonstration purposes — not cryptographically secure.
 */

// Simple hash function for TOTP simulation
const simpleHash = (input: string): number => {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
};

/**
 * Generate a TOTP-like code based on current time window (30-second intervals).
 * Uses a secret key and the current time period to produce a deterministic 6-digit code.
 */
export const generateTOTP = (secret: string = 'PDM-HOSPITAL-MFA-SECRET'): string => {
  const timePeriod = Math.floor(Date.now() / 30000); // 30-second window
  const input = `${secret}-${timePeriod}`;
  const hash = simpleHash(input);
  const code = (hash % 1000000).toString().padStart(6, '0');
  return code;
};

/**
 * Verify a TOTP code. Accepts codes from the current and previous time window
 * to handle edge cases where the code changes right as the user submits.
 */
export const verifyTOTP = (inputCode: string, secret: string = 'PDM-HOSPITAL-MFA-SECRET'): boolean => {
  const currentCode = generateTOTP(secret);
  
  // Also accept previous window's code (grace period)
  const prevTimePeriod = Math.floor(Date.now() / 30000) - 1;
  const prevInput = `${secret}-${prevTimePeriod}`;
  const prevHash = simpleHash(prevInput);
  const prevCode = (prevHash % 1000000).toString().padStart(6, '0');
  
  return inputCode === currentCode || inputCode === prevCode;
};

/**
 * Get the number of seconds remaining in the current TOTP window.
 */
export const getTimeRemaining = (): number => {
  return 30 - (Math.floor(Date.now() / 1000) % 30);
};
