/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MessageIFrame } from "../content/components/message/messageIFrame.mjs";
import { summaryActions } from "../content/reducer/reducerSummary.mjs";

describe("MessageIFrame", () => {
  it("only waits once for quotes which have no height", async () => {
    let iframe = document.createElement("iframe");
    document.body.appendChild(iframe);
    // Separated by text, otherwise the quotes would be merged.
    for (let i = 0; i < 5; i++) {
      let quote = iframe.contentDocument.createElement("blockquote");
      quote.textContent = "quote";
      iframe.contentDocument.body.append("text", quote);
    }
    let component = {
      _waitingForDom: false,
      props: { initialPosition: 1, prefs: { hideQuoteLength: 5 } },
    };

    let start = performance.now();
    await MessageIFrame.prototype.detectQuotes.call(component, iframe);

    // Waiting for a single quote takes a bit over half a second.
    assert.ok(performance.now() - start < 1200);
    assert.equal(component._waitingForDom, false);
    iframe.remove();
  });
});

describe("Phishing detection", () => {
  async function isMarkedAsPhishing(t, enabled) {
    let savedOpenPgp = browser.convOpenPgp;
    browser.convOpenPgp = { async handleMessageStreamed() {} };
    t.after(() => (browser.convOpenPgp = savedOpenPgp));
    t.mock.method(browser.conversations, "getCorePref", async (name) =>
      name == "mail.phishing.detection.enabled" ? enabled : true
    );
    let iframe = document.createElement("iframe");
    document.body.appendChild(iframe);
    iframe.contentDocument.body.innerHTML =
      '<form action="https://example.com/"></form>';

    let actions = [];
    await summaryActions.msgStreamLoadFinished({ id: 1, iframe })(
      (action) => actions.push(action),
      () => ({ messages: { msgData: [{ id: 1 }] }, summary: { tabId: 1 } })
    );
    iframe.remove();
    return actions.some((a) => a.payload?.isPhishing);
  }

  it("warns about forms when enabled", async (t) => {
    assert.equal(await isMarkedAsPhishing(t, true), true);
  });

  it("does not warn when the detection is disabled", async (t) => {
    assert.equal(await isMarkedAsPhishing(t, false), false);
  });
});
