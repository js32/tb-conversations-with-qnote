/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import * as RTK from "@reduxjs/toolkit";
import { createFakeData } from "./utils.mjs";
import { conversationActions } from "../content/reducer/reducerConversation.mjs";
import { conversationApp } from "../content/reducer/reducer.mjs";

describe("showConversation", () => {
  let savedGloda;
  let queryListener;

  beforeEach(() => {
    savedGloda = browser.convGloda;
    browser.convGloda = {
      queryConversationMessages: {
        addListener(listener) {
          queryListener = listener;
        },
        async removeListener() {},
      },
    };
  });

  afterEach(() => {
    browser.convGloda = savedGloda;
  });

  it("does not display a conversation which finishes loading after another was selected", async (t) => {
    let finishFirst;
    t.mock.method(browser.conversations, "getQNoteForMessage", (id) =>
      id == 1 ? new Promise((resolve) => (finishFirst = resolve)) : null
    );
    let updateSpy = t.mock.method(browser.messages, "update", async () => {});
    let store = RTK.configureStore({
      reducer: conversationApp,
      middleware: (getDefault) => getDefault({ serializableCheck: false }),
    });
    let settle = () => new Promise((resolve) => setTimeout(resolve, 20));

    for (let id of [1, 2]) {
      await store.dispatch(
        conversationActions.showConversation({ msgIds: [id] })
      );
      queryListener({
        conversationId: store.getState().conversation.currentId,
        initial: [createFakeData({ id }, new Map())],
      });
      await settle();
    }
    finishFirst(null);
    await settle();

    assert.deepEqual(
      store.getState().messages.msgData.map((m) => m.id),
      [2]
    );
    assert.deepEqual(
      updateSpy.mock.calls.map((c) => c.arguments[0]),
      [2]
    );
  });
});
