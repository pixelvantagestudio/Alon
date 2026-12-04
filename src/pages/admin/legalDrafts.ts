import { Policy } from '../../lib/legal'

// Drafts are loaded into the editor on request. Existing public content is untouched.
export const LEGAL_DRAFTS: Record<Policy, string> = {
  privacy: `## Who operates Alon
Alon is an independent Filipino music project developed by PixelVantage Studio. Use the [privacy inquiry form](/contact?topic=privacy#inquiry) to ask about your data or request the contact details of the person responsible for privacy.

## What we collect and why
- Artist applications include your contact details, artist or band name, genre, biography and submitted links. We use them to review and respond to applications. Approved profiles may appear publicly after permission is confirmed.
- The listener waitlist holds your email, optional name and agreement to receive launch updates. Artist marketing permission is a separate, optional choice.
- Contact, privacy, copyright, partnership and sponsorship forms collect your contact details and the information needed to respond. Copyright reports also ask for the work, where it appears and your authority to report it.
- Voluntary contributions go through PayPal. Alon may keep contribution and verification records, such as amounts, fees, campaign assignments, dates and transaction references. Card payment details are handled by PayPal.
- Alon stores necessary browser preferences, admin sign-in state and form cooldown timestamps. With analytics permission, an application or waitlist signup can include referral and campaign details from the current URL. See the [Cookie Policy](/cookies).

## Who may receive data
Authorized administrators access submissions and payment verification records. Supabase provides hosting for stored data and authentication. Site hosting and image providers may process technical request data. PayPal and external sites handle information under their own policies. Alon may disclose information when legitimately required by law or to address a rights dispute, subject to applicable safeguards.

## Retention and your choices
We retain information as needed to handle the submission, maintain applicable records or resolve disputes. Contact us to ask about the retention period for a particular record or to withdraw optional permission. Your rights under the Philippine Data Privacy Act include access, correction and, where applicable, objection, erasure or blocking and portability. You can also lodge a complaint with the [National Privacy Commission](https://privacy.gov.ph/data-subject-rights/).`,
  terms: `## Using Alon
Alon is in development. You can browse public pages, apply as an artist, join the listener waitlist or contact the team. Alon does not currently provide music streaming or public listener accounts. An application does not guarantee approval or publication.

## Material you submit
Submit accurate information and only material or links you are entitled to share. Artists retain rights in their work. When you authorize a public profile, you permit Alon to display the approved profile information and images in its directory. Request edits or removal through [Contact and Support](/contact). For an infringement concern, see the [Copyright and Takedown Policy](/copyright).

## Acceptable use
Respect other people’s rights and privacy. Do not impersonate people, submit spam or malicious material, or interfere with the site or its security. Alon may review, restrict or remove material for abuse, rights concerns or security reasons.

## Voluntary contributions
Alon may accept voluntary contributions toward development through PayPal. A contribution does not purchase a subscription, ownership interest or promised return. PayPal handles payment processing. For a payment concern, [contact us](/contact) with the relevant reference and campaign. Do not send card numbers or passwords.

## Applicable rights
These terms are intended for use in the Philippines and are subject to applicable law. They do not waive mandatory rights or remedies. Questions can be sent through [Contact and Support](/contact).`,
  cookie: `## Your choices
Use Cookie Settings in the footer to accept all categories, reject all optional cookies, or set optional preferences separately. Optional uses start off. You can change or withdraw your choice any time in the same menu. A different browser or device may ask for its own choice.

## How updates work
Alon asks for a fresh choice when this policy changes or a saved preference expires. Clearing browser storage also clears the stored preference. Withdrawal stops future optional collection through Alon and does not remove data already included in a submitted form. Use our [privacy inquiry form](/contact?topic=privacy#inquiry) to ask about that data.

## External destinations
PayPal and external social or music services may use their own storage when you visit them. Some public images are served from their original hosts. Alon’s controls apply to optional uses on this site.`,
  copyright: `## Report a concern
If you own a right or are authorized to act for the owner, use the complaint form on this page. Identify the original work, the exact page or material on Alon, and why you believe the use is unauthorized. Explain your role and confirm the report is made in good faith. Provide a reply address. Send links or descriptions rather than passwords, ID documents or copies of the disputed media.

## How Alon handles reports
The team reviews reports manually and may ask for clarification, check authorization, temporarily restrict material, remove it or leave it available after review. Where appropriate, we may notify the person who supplied the material and share relevant details needed to respond. We aim to limit sharing of private contact information.

## Responses and external remedies
If your material was restricted and you believe that was a mistake, respond to the team with the original report reference or page and the basis for your authorization. Alon reviews responses before deciding whether to restore material. This internal process does not prevent access to other remedies under Philippine law. See the [IPOPHL enforcement office](https://www.ipophil.gov.ph/intellectual-property-rights-enforcement-office-ieo/) for official reporting options.`,
}
