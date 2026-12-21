// What every page of a request knows: the language and its texts, the person, the form token, where it is, and the
// ad settings with the person's ad choice.
import { COOKIES } from '../http/cookies.js';
import { hasAcceptedTerms } from '../domain/terms.js';
import { languageOf, languagePack } from './i18n/languages.js';

const AD_CHOICES = new Set(['granted', 'denied']);

function adsChoiceOf(cookies) {
  const choice = cookies.get(COOKIES.ads);
  return AD_CHOICES.has(choice) ? choice : null;
}

/** Builds the view context of a request; `settings` holds { ads, operator } from the configuration. */
export function viewContextFactory(settings) {
  return (context) => ({
    ...languagePack(languageOf(context.cookies.get(COOKIES.language), context.request.headers['accept-language'])),
    user: context.user,
    isMember: context.user !== null && hasAcceptedTerms(context.user),
    csrfToken: context.csrfToken,
    currentPath: `${context.path}${context.query.size > 0 ? `?${context.query}` : ''}`,
    ads: settings.ads,
    adsChoice: adsChoiceOf(context.cookies),
    operator: settings.operator,
  });
}
