import crypto from "node:crypto";

const CLIENT_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function randomToken(length: number, alphabet: string) {
  let token = "";

  for (let index = 0; index < length; index += 1) {
    token += alphabet[crypto.randomInt(0, alphabet.length)];
  }

  return token;
}

export function generateClientCode() {
  return randomToken(6, CLIENT_CODE_ALPHABET);
}

export function generateTemporaryPassword() {
  return randomToken(10, PASSWORD_ALPHABET);
}
