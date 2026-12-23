/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { getContactPhoto } from "../content/reducer/contacts.mjs";

describe("getContactPhoto", () => {
  let savedGetPhoto;
  let savedCreateObjectURL;

  beforeEach(() => {
    savedGetPhoto = browser.contacts.getPhoto;
    savedCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = (file) => `blob:${file}`;
  });

  afterEach(() => {
    browser.contacts.getPhoto = savedGetPhoto;
    URL.createObjectURL = savedCreateObjectURL;
  });

  it("continues loading photos after one has failed", async (t) => {
    t.mock.method(console, "error", () => {});
    browser.contacts.getPhoto = async (id) => {
      if (id == "broken") {
        throw new Error("Failed to load photo");
      }
      return id == "none" ? null : id;
    };

    let loaded = [];
    for (let id of ["broken", "none", "photo1", "photo2"]) {
      getContactPhoto(1, id, (action) => loaded.push(action.payload.url));
    }
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.deepEqual(loaded, ["blob:photo1", "blob:photo2"]);
  });

  it("does not try to load a photo without a contact", (t) => {
    let getPhoto = t.mock.fn(async () => null);
    browser.contacts.getPhoto = getPhoto;

    getContactPhoto(1, undefined, () => {});

    assert.equal(getPhoto.mock.calls.length, 0);
  });
});
