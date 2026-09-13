export interface SecretsEncryptor {
  encrypt(plaintext: string): string;
  decrypt(ciphertext: string): string;
}
