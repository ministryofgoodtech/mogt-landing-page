import { site } from "@/config/site";

/** Click-to-chat link. This does not send a message by itself. */
export function whatsAppChatHref(): string {
  return `${site.contact.whatsappHref}?text=${encodeURIComponent(site.contact.whatsappChatMessage)}`;
}
