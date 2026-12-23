/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, cleanup, render } from "@testing-library/react";
import React from "react";
import * as ReactRedux from "react-redux";
import * as RTK from "@reduxjs/toolkit";
import { Message } from "../content/components/message/message.mjs";
import { MessageList } from "../content/components/message/messageList.mjs";
import { conversationApp } from "../content/reducer/reducer.mjs";
import { messageActions } from "../content/reducer/reducerMessages.mjs";
import { summaryActions } from "../content/reducer/reducerSummary.mjs";

function createMessage(id, index, extra = {}) {
  return {
    id,
    initialPosition: index,
    expanded: false,
    read: true,
    date: "date",
    fullDate: "full date",
    from: { name: "from", email: "from@example.com", contactId: `c${id}` },
    to: [],
    cc: [],
    bcc: [],
    attachments: [],
    attachmentsPlural: "",
    tags: [],
    snippet: "",
    subject: "",
    realFrom: "from@example.com",
    hasRemoteContent: false,
    smimeReload: false,
    multipleRecipients: false,
    recipientsIncludeLists: false,
    ...extra,
  };
}

describe("MessageList", () => {
  let store;
  let dispatch;
  let saved;

  beforeEach((t) => {
    saved = {
      convMsgWindow: browser.convMsgWindow,
      convCalendar: browser.convCalendar,
      convOpenPgp: browser.convOpenPgp,
    };
    browser.convMsgWindow = {
      onMsgHasRemoteContent: { addListener() {}, removeListener() {} },
    };
    browser.convCalendar = { async messageUnloaded() {} };
    browser.convOpenPgp = {
      async beforeStreamingMessage() {},
      async handleMessageStreamed() {},
    };
    t.mock.method(browser.conversations, "streamMessage", async () => true);
    t.mock.method(console, "warn", () => {});
    t.mock.method(window, "scrollTo", () => {});

    store = RTK.configureStore({ reducer: conversationApp });
    dispatch = (action) => act(async () => store.dispatch(action));
    render(
      React.createElement(
        ReactRedux.Provider,
        { store },
        React.createElement(MessageList)
      )
    );
  });

  afterEach(() => {
    cleanup();
    Object.assign(browser, saved);
  });

  it("only re-renders the messages which have changed", async (t) => {
    await dispatch(
      messageActions.replaceConversation({
        messages: [1, 2, 3].map((id, i) => createMessage(id, i)),
      })
    );
    await dispatch(summaryActions.incIframesLoading());

    let renderSpy = t.mock.method(Message.prototype, "render");
    await dispatch(summaryActions.incIframesLoading());
    await dispatch(summaryActions.decIframesLoading());
    assert.equal(renderSpy.mock.calls.length, 0);

    await dispatch(
      messageActions.addContactPhoto({ id: 2, contactId: "c2", url: "blob:a" })
    );
    assert.equal(renderSpy.mock.calls.length, 1);
  });

  it("only offers to unmark junk when there is a single message", async () => {
    let show = (count) =>
      dispatch(
        messageActions.replaceConversation({
          messages: Array.from({ length: count }, (_, i) =>
            createMessage(i + 1, i, { expanded: true, isJunk: true })
          ),
        })
      );

    await show(1);
    assert.equal(document.querySelectorAll(".junkBar").length, 1);
    await show(2);
    assert.equal(document.querySelectorAll(".junkBar").length, 0);
  });

  it("gets late attachments once for every message in each conversation", async (t) => {
    let pending = [];
    let spy = t.mock.method(
      browser.conversations,
      "getLateAttachments",
      () => new Promise((resolve) => pending.push(() => resolve([])))
    );

    for (let ids of [
      [1, 2, 3],
      [11, 12, 13],
    ]) {
      spy.mock.resetCalls();
      await dispatch(
        messageActions.replaceConversation({
          messages: ids.map((id, i) =>
            createMessage(id, i, {
              expanded: true,
              needsLateAttachments: true,
              scrollTo: i == 2,
            })
          ),
        })
      );
      for (let id of ids) {
        await dispatch(messageActions.setPhishing({ id, isPhishing: false }));
      }
      await act(async () => pending.splice(0).forEach((resolve) => resolve()));

      assert.deepEqual(
        spy.mock.calls.map((c) => c.arguments[0]).sort((a, b) => a - b),
        ids
      );
      assert.ok(
        store
          .getState()
          .messages.msgData.every((m) => m.needsLateAttachments === false)
      );
    }
  });
});
