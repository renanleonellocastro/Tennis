// Saving uploaded files, one saved match, its opponent's name and its removal.
import { buildReport } from '../../../../viewer/js/report/model.js';
import { makeContext } from '../../../../viewer/js/ui/context.js';
import { reportHtml } from '../../../../viewer/js/ui/page.js';
import { checkedUploads, MAX_FILE_BYTES, MAX_FILES } from '../../adapters/fit/upload_guard.js';
import { opponentName } from '../../domain/person_fields.js';
import { matchPage } from '../../web/views/match_view.js';
import { uploadPage, uploadResultPage } from '../../web/views/upload_view.js';
import { readMultipart } from '../body_reader.js';
import { flashOf, member } from '../guards.js';
import { HttpError } from '../http_error.js';
import { redirectReply } from '../reply.js';
import { messageOf, replyToInvalid } from '../validation_reply.js';

// The files, plus room for the multipart framing and the few text fields of the form.
const UPLOAD_LIMIT_BYTES = MAX_FILES * MAX_FILE_BYTES + 64 * 1024;

/** The words of a file that could not be read: the viewer's own message for each problem. */
function failureText(view, failure) {
  const text = view.viewerTexts.errors[failure.code] ?? view.viewerTexts.errors.unexpected;
  return typeof text === 'function' ? text(failure.details) : text;
}

/** One match saved or found again goes straight to it; anything else shows what happened to each file. */
function outcomeReply(view, outcome) {
  const { saved, duplicates, failures } = outcome;
  if (failures.length === 0 && saved.length + duplicates.length === 1) {
    return redirectReply(saved.length === 1 ? `/matches/${saved[0]}?saved` : `/matches/${duplicates[0]}?duplicate`);
  }
  if (failures.length === 0 && duplicates.length === 0) {
    return redirectReply(`/history?saved=${saved.length}`);
  }
  return uploadResultPage(view, outcome, (failure) => failureText(view, failure));
}

export class MatchController {
  /** deps: { library, limits } */
  constructor(deps) {
    this.deps = deps;
  }

  register(router) {
    router.add('GET', '/upload', member((context) => uploadPage(context.view)));
    router.add('POST', '/upload', member((context) => this.upload(context)));
    router.add('GET', '/matches/:id', member((context) => this.show(context)));
    router.add('POST', '/matches/:id/opponent', member((context) => this.rename(context)));
    router.add('POST', '/matches/:id/delete', member((context) => this.remove(context)));
  }

  async upload(context) {
    if (!this.deps.limits.uploadByUser.tryTake(context.user.id)) {
      throw new HttpError(429, 'tooMany');
    }
    const form = await readMultipart(context.request, UPLOAD_LIMIT_BYTES);
    try {
      const files = await checkedUploads(form.getAll('files').filter((entry) => typeof entry !== 'string'));
      return outcomeReply(context.view, await this.deps.library.importFiles(context.user, files, opponentName(form.get('opponent'))));
    } catch (error) {
      return replyToInvalid(error, () => uploadPage(context.view, { error: messageOf(context.view, error), status: 422 }));
    }
  }

  matchOf(context) {
    const match = this.deps.library.match(context.user, context.params.id);
    if (match === null) {
      throw new HttpError(404, 'notFound');
    }
    return match;
  }

  /** The report is rendered here with the viewer's own cards; the browser only draws the charts. */
  show(context) {
    const { view } = context;
    const match = this.matchOf(context);
    const names = [context.user.displayName, match.opponent];
    const report = makeContext({ report: buildReport(match.snapshot), language: view.language, names });
    const flash = flashOf(context.query, { saved: view.t.upload.savedOne, duplicate: view.t.upload.duplicateOne, renamed: view.t.match.renamed });
    return matchPage(view, { match, reportHtml: reportHtml(report), data: { snapshot: match.snapshot, language: view.language, names }, flash });
  }

  rename(context) {
    const match = this.matchOf(context);
    this.deps.library.rename(context.user, match.id, opponentName(context.form.get('opponent')));
    return redirectReply(`/matches/${match.id}?renamed`);
  }

  remove(context) {
    if (!this.deps.library.remove(context.user, context.params.id)) {
      throw new HttpError(404, 'notFound');
    }
    return redirectReply('/history?deleted');
  }
}
