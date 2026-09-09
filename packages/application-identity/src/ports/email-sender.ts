export interface EmailSender {
  sendMagicLink(email: string, magicLinkUrl: string): Promise<void>;
  sendInvitation(email: string, orgName: string, inviteUrl: string): Promise<void>;
}
