/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import React from "react";
import * as ReactRedux from "react-redux";
import { Message } from "./message.mjs";

/**
 * Handles display of the list of messages.
 *
 * @param {object} options
 * @param {Function} options.dispatch
 * @param {object} options.messages
 * @param {object} options.summary
 */
function _MessageList({ dispatch, messages, summary }) {
  // Keep a reference to child elements so `.focus()`
  // can be called on them in response to a `advanceMessage()`
  // call. The actual ref is stored in `React.useRef().current`
  const { current: childRefs } = React.useRef([]);

  // These need to be stable across renders, otherwise every message would be
  // re-rendered whenever anything in the store changes.
  const setRef = React.useCallback(
    (index, ref) => {
      childRefs[index] = ref;
    },
    [childRefs]
  );
  const advanceMessage = React.useCallback(
    (index, step) => {
      childRefs[index + step]?.focus();
    },
    [childRefs]
  );

  return React.createElement(
    "ul",
    { id: "messageList" },
    !!messages.msgData &&
      messages.msgData.map((message, index) =>
        React.createElement(Message, {
          key: index,
          autoMarkAsRead: summary.autoMarkAsRead,
          browserBackgroundColor: summary.browserBackgroundColor,
          browserForegroundColor: summary.browserForegroundColor,
          darkReaderEnabled: summary.darkReaderEnabled,
          defaultFontSize: summary.defaultFontSize,
          dispatch,
          displayingMultipleMsgs: messages.msgData.length > 1,
          hideQuickReply: summary.prefs.hideQuickReply,
          // Only pass if there are any loading, so that messages don't re-render
          // each time the count changes.
          iframesLoading: summary.iframesLoading > 0,
          index,
          isInTab: summary.isInTab,
          isLastMessage: index == messages.msgData.length - 1,
          isStandalone: summary.isStandalone,
          message,
          tenPxFactor: summary.tenPxFactor,
          prefs: summary.prefs,
          advanceMessage,
          setRef,
          tabId: summary.tabId,
          winId: summary.windowId,
        })
      )
  );
}

export const MessageList = ReactRedux.connect(
  /** @param {{messages: object[], summary: object}} state */
  (state) => {
    return {
      messages: state.messages,
      summary: state.summary,
    };
  }
)(_MessageList);
