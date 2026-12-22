(function initZkvI18n() {
  "use strict";

  const normLang = (v) =>
    typeof v === "string" && v.trim().toLowerCase().startsWith("hi") ? "hi" : "en";
  const normTheme = (v) => (v === "light" ? "light" : "dark");
  const normKey = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();

  const FILE_LABELS = {
  "en": {
    "choose": "Choose File",
    "empty": "No file chosen"
  },
  "hi": {
    "choose": "\u092b\u093c\u093e\u0907\u0932 \u091a\u0941\u0928\u0947\u0902",
    "empty": "\u0915\u094b\u0908 \u092b\u093c\u093e\u0907\u0932 \u0928\u0939\u0940\u0902 \u091a\u0941\u0928\u0940 \u0917\u0908"
  }
};
  const DECRYPT_I18N = {
  "heading": {
    "en": "Decrypt files",
    "hi": "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902"
  },
  "passLabel": {
    "en": "Decryption Password",
    "hi": "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u093e\u0938\u0935\u0930\u094d\u0921"
  },
  "placeholder": {
    "en": "Enter the password used for encryption",
    "hi": "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0947 \u0932\u093f\u090f \u0909\u092a\u092f\u094b\u0917 \u0915\u093f\u092f\u093e \u0917\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902"
  },
  "keyHelper": {
    "en": "Private key (.key, for key-pair files)",
    "hi": "\u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 (.key, \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f)"
  },
  "dropStrong": {
    "en": "Drag & drop .enc files here",
    "hi": ".enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0947\u0902 \u0914\u0930 \u091b\u094b\u0921\u093c\u0947\u0902"
  },
  "dropSmall": {
    "en": "Only .enc files \u2022 Multiple selection supported",
    "hi": "\u0915\u0947\u0935\u0932 .enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u091a\u092f\u0928 \u0938\u092e\u0930\u094d\u0925\u093f\u0924"
  },
  "dropAria": {
    "en": "Choose encrypted files",
    "hi": "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u091a\u0941\u0928\u0947\u0902"
  },
  "decryptBtn": {
    "en": "\ud83d\udd13 Decrypt & Download",
    "hi": "\ud83d\udd13 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0914\u0930 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  },
  "clearBtn": {
    "en": "Clear All",
    "hi": "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902"
  },
  "decrypting": {
    "en": "Decrypting\u2026",
    "hi": "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026"
  }
};
  const HI_PHRASES = [
  [
    "Your password and file contents never leave this device. A unique random key encrypts each file, and that key is protected by your password or a recipient\u2019s RSA public key.",
    "\u0906\u092a\u0915\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0914\u0930 \u092b\u093c\u093e\u0907\u0932 \u0915\u0940 \u0938\u093e\u092e\u0917\u094d\u0930\u0940 \u0915\u092d\u0940 \u092d\u0940 \u0907\u0938 \u0921\u093f\u0935\u093e\u0907\u0938 \u0938\u0947 \u092c\u093e\u0939\u0930 \u0928\u0939\u0940\u0902 \u091c\u093e\u0924\u0940\u0964 \u090f\u0915 \u0905\u0928\u0942\u0920\u0940 \u0930\u0948\u0902\u0921\u092e \u0915\u0941\u0902\u091c\u0940 \u092a\u094d\u0930\u0924\u094d\u092f\u0947\u0915 \u092b\u093c\u093e\u0907\u0932 \u0915\u094b \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0924\u0940 \u0939\u0948, \u0914\u0930 \u0935\u0939 \u0915\u0941\u0902\u091c\u0940 \u0906\u092a\u0915\u0947 \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u092f\u093e \u092a\u094d\u0930\u093e\u092a\u094d\u0924\u0915\u0930\u094d\u0924\u093e \u0915\u0940 RSA \u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 \u0938\u0947 \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u0930\u0939\u0924\u0940 \u0939\u0948\u0964"
  ],
  [
    "Your password and file contents never leave this device. A unique random key encrypts each file, and that key is protected by your password or a recipient's RSA public key.",
    "\u0906\u092a\u0915\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0914\u0930 \u092b\u093c\u093e\u0907\u0932 \u0915\u0940 \u0938\u093e\u092e\u0917\u094d\u0930\u0940 \u0915\u092d\u0940 \u092d\u0940 \u0907\u0938 \u0921\u093f\u0935\u093e\u0907\u0938 \u0938\u0947 \u092c\u093e\u0939\u0930 \u0928\u0939\u0940\u0902 \u091c\u093e\u0924\u0940\u0964 \u090f\u0915 \u0905\u0928\u0942\u0920\u0940 \u0930\u0948\u0902\u0921\u092e \u0915\u0941\u0902\u091c\u0940 \u092a\u094d\u0930\u0924\u094d\u092f\u0947\u0915 \u092b\u093c\u093e\u0907\u0932 \u0915\u094b \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0924\u0940 \u0939\u0948, \u0914\u0930 \u0935\u0939 \u0915\u0941\u0902\u091c\u0940 \u0906\u092a\u0915\u0947 \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u092f\u093e \u092a\u094d\u0930\u093e\u092a\u094d\u0924\u0915\u0930\u094d\u0924\u093e \u0915\u0940 RSA \u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 \u0938\u0947 \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u0930\u0939\u0924\u0940 \u0939\u0948\u0964"
  ],
  [
    "How it works: Your files are encrypted 100% in your browser using AES-256-GCM. The encrypted output can be safely uploaded to Google Drive, AWS, Azure, Dropbox, or any cloud service. No data is sent to our servers.",
    "\u092f\u0939 \u0915\u0948\u0938\u0947 \u0915\u093e\u092e \u0915\u0930\u0924\u093e \u0939\u0948: \u0906\u092a\u0915\u0940 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 AES-256-GCM \u0915\u093e \u0909\u092a\u092f\u094b\u0917 \u0915\u0930\u0915\u0947 \u0906\u092a\u0915\u0947 \u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u092e\u0947\u0902 100% \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b\u0924\u0940 \u0939\u0948\u0902\u0964 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u0906\u0909\u091f\u092a\u0941\u091f \u0915\u094b Google Drive, AWS, Azure, Dropbox \u092f\u093e \u0915\u093f\u0938\u0940 \u092d\u0940 \u0915\u094d\u0932\u093e\u0909\u0921 \u0938\u0947\u0935\u093e \u092a\u0930 \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u0930\u0942\u092a \u0938\u0947 \u0905\u092a\u0932\u094b\u0921 \u0915\u093f\u092f\u093e \u091c\u093e \u0938\u0915\u0924\u093e \u0939\u0948\u0964 \u0939\u092e\u093e\u0930\u0947 \u0938\u0930\u094d\u0935\u0930 \u092a\u0930 \u0915\u094b\u0908 \u0921\u0947\u091f\u093e \u0928\u0939\u0940\u0902 \u092d\u0947\u091c\u093e \u091c\u093e\u0924\u093e \u0939\u0948\u0964"
  ],
  [
    "If you lose your password, your encrypted files cannot be recovered. This ensures true zero-knowledge privacy.",
    "\u092f\u0926\u093f \u0906\u092a \u0905\u092a\u0928\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u092d\u0942\u0932 \u091c\u093e\u0924\u0947 \u0939\u0948\u0902, \u0924\u094b \u0906\u092a\u0915\u0940 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0935\u093e\u092a\u0938 \u0928\u0939\u0940\u0902 \u0932\u093e\u0908 \u091c\u093e \u0938\u0915\u0924\u0940\u0902\u0964 \u092f\u0939 \u0938\u091a\u094d\u091a\u0940 \u091c\u093c\u0940\u0930\u094b-\u0928\u0949\u0932\u0947\u091c \u0917\u094b\u092a\u0928\u0940\u092f\u0924\u093e \u0938\u0941\u0928\u093f\u0936\u094d\u091a\u093f\u0924 \u0915\u0930\u0924\u093e \u0939\u0948\u0964"
  ],
  [
    "Use a recipient\u2019s public key. Only the matching encrypted private key can unlock these files.",
    "\u092a\u094d\u0930\u093e\u092a\u094d\u0924\u0915\u0930\u094d\u0924\u093e \u0915\u0940 \u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 \u0915\u093e \u0909\u092a\u092f\u094b\u0917 \u0915\u0930\u0947\u0902\u0964 \u0915\u0947\u0935\u0932 \u092e\u093f\u0932\u0924\u0940 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 \u0939\u0940 \u0907\u0928 \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u094b \u0905\u0928\u0932\u0949\u0915 \u0915\u0930 \u0938\u0915\u0924\u0940 \u0939\u0948\u0964"
  ],
  [
    "It creates two linked keys: a public key you can safely share to encrypt files, and a private key that stays secret and unlocks them. \u201c4096\u201d is the key length, chosen for strong long-term protection.",
    "\u092f\u0939 \u0926\u094b \u091c\u0941\u0921\u093c\u0940 \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901 \u092c\u0928\u093e\u0924\u093e \u0939\u0948: \u090f\u0915 \u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 \u091c\u093f\u0938\u0947 \u0906\u092a \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u0930\u0942\u092a \u0938\u0947 \u0938\u093e\u091d\u093e \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902, \u0914\u0930 \u090f\u0915 \u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 \u091c\u094b \u0917\u094b\u092a\u0928\u0940\u092f \u0930\u0939\u0924\u0940 \u0939\u0948 \u0914\u0930 \u0909\u0928\u094d\u0939\u0947\u0902 \u0905\u0928\u0932\u0949\u0915 \u0915\u0930\u0924\u0940 \u0939\u0948\u0964 \u201c4096\u201d \u0915\u0941\u0902\u091c\u0940 \u0915\u0940 \u0932\u0902\u092c\u093e\u0908 \u0939\u0948, \u091c\u094b \u0926\u0940\u0930\u094d\u0918\u0915\u093e\u0932\u093f\u0915 \u0938\u0941\u0930\u0915\u094d\u0937\u093e \u0915\u0947 \u0932\u093f\u090f \u091a\u0941\u0928\u0940 \u0917\u0908 \u0939\u0948\u0964"
  ],
  [
    "AES-256-GCM \u2022 PBKDF2-HMAC-SHA256 (600,000 iterations) \u2022 96-bit Random IV \u2022 SHA-256 Integrity",
    "AES-256-GCM \u2022 PBKDF2-HMAC-SHA256 (600,000 \u0907\u091f\u0930\u0947\u0936\u0928) \u2022 96-\u092c\u093f\u091f \u0930\u0948\u0902\u0921\u092e IV \u2022 SHA-256 \u0905\u0916\u0902\u0921\u0924\u093e"
  ],
  [
    "No. Upload only the downloaded .enc file; decrypt it locally when needed.",
    "\u0928\u0939\u0940\u0902\u0964 \u0915\u0947\u0935\u0932 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0940 \u0917\u0908 .enc \u092b\u093c\u093e\u0907\u0932 \u0905\u092a\u0932\u094b\u0921 \u0915\u0930\u0947\u0902; \u091c\u093c\u0930\u0942\u0930\u0924 \u092a\u0921\u093c\u0928\u0947 \u092a\u0930 \u0907\u0938\u0947 \u0932\u094b\u0915\u0932 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902\u0964"
  ],
  [
    "Remember this password! Without it, your files cannot be decrypted.",
    "\u0907\u0938 \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0915\u094b \u092f\u093e\u0926 \u0930\u0916\u0947\u0902! \u0907\u0938\u0915\u0947 \u092c\u093f\u0928\u093e \u0906\u092a\u0915\u0940 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0928\u0939\u0940\u0902 \u0915\u0940 \u091c\u093e \u0938\u0915\u0924\u0940\u0902\u0964"
  ],
  [
    "Check the tamper-evident SHA-256 audit hash without exposing any data.",
    "\u0915\u094b\u0908 \u092d\u0940 \u0921\u0947\u091f\u093e \u0909\u091c\u093e\u0917\u0930 \u0915\u093f\u090f \u092c\u093f\u0928\u093e \u091b\u0947\u0921\u093c\u091b\u093e\u0921\u093c-\u0930\u094b\u0927\u0940 SHA-256 \u0911\u0921\u093f\u091f \u0939\u0948\u0936 \u091c\u093e\u0901\u091a\u0947\u0902\u0964"
  ],
  [
    "Protected in your browser before a download begins.",
    "\u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0936\u0941\u0930\u0942 \u0939\u094b\u0928\u0947 \u0938\u0947 \u092a\u0939\u0932\u0947 \u0906\u092a\u0915\u0947 \u092c\u094d\u0930\u093e\u0909\u091c\u093c\u0930 \u092e\u0947\u0902 \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924\u0964"
  ],
  [
    "Supports any file type \u2022 Any size \u2022 Multiple files",
    "\u0915\u093f\u0938\u0940 \u092d\u0940 \u092b\u093c\u093e\u0907\u0932 \u092a\u094d\u0930\u0915\u093e\u0930 \u0915\u093e \u0938\u092e\u0930\u094d\u0925\u0928 \u2022 \u0915\u094b\u0908 \u092d\u0940 \u0906\u0915\u093e\u0930 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u092b\u093c\u093e\u0907\u0932\u0947\u0902"
  ],
  [
    "Only .enc files \u2022 Multiple selection supported",
    "\u0915\u0947\u0935\u0932 .enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u2022 \u090f\u0915\u093e\u0927\u093f\u0915 \u091a\u092f\u0928 \u0938\u092e\u0930\u094d\u0925\u093f\u0924"
  ],
  [
    "Drag & drop files here or click to browse",
    "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0915\u0930 \u091b\u094b\u0921\u093c\u0947\u0902 \u092f\u093e \u092c\u094d\u0930\u093e\u0909\u091c\u093c \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0915\u094d\u0932\u093f\u0915 \u0915\u0930\u0947\u0902"
  ],
  [
    "Enter a strong password (min 12 characters)",
    "\u090f\u0915 \u092e\u091c\u093c\u092c\u0942\u0924 \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902 (\u0915\u092e \u0938\u0947 \u0915\u092e 12 \u0905\u0915\u094d\u0937\u0930)"
  ],
  [
    "Create a strong password (min 12 characters)",
    "\u090f\u0915 \u092e\u091c\u093c\u092c\u0942\u0924 \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u092c\u0928\u093e\u090f\u0901 (\u0915\u092e \u0938\u0947 \u0915\u092e 12 \u0905\u0915\u094d\u0937\u0930)"
  ],
  [
    "Generate & Download RSA-4096 Key Pair",
    "RSA-4096 \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092c\u0928\u093e\u090f\u0901 \u0914\u0930 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  ],
  [
    "Enter the password used for encryption",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0947 \u0932\u093f\u090f \u0909\u092a\u092f\u094b\u0917 \u0915\u093f\u092f\u093e \u0917\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902"
  ],
  [
    "Private key (.key, for key-pair files)",
    "\u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 (.key, \u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092b\u093c\u093e\u0907\u0932\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f)"
  ],
  [
    "How does zero-knowledge encryption work?",
    "\u091c\u093c\u0940\u0930\u094b-\u0928\u0949\u0932\u0947\u091c \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u0915\u0948\u0938\u0947 \u0915\u093e\u092e \u0915\u0930\u0924\u093e \u0939\u0948?"
  ],
  [
    "Can my cloud provider read my files?",
    "\u0915\u094d\u092f\u093e \u092e\u0947\u0930\u093e \u0915\u094d\u0932\u093e\u0909\u0921 \u092a\u094d\u0930\u0926\u093e\u0924\u093e \u092e\u0947\u0930\u0940 \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092a\u0922\u093c \u0938\u0915\u0924\u093e \u0939\u0948?"
  ],
  [
    "Drop .enc file to verify integrity",
    "\u0905\u0916\u0902\u0921\u0924\u093e \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f .enc \u092b\u093c\u093e\u0907\u0932 \u092f\u0939\u093e\u0901 \u091b\u094b\u0921\u093c\u0947\u0902"
  ],
  [
    "Drag & drop .enc files here",
    ".enc \u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u0916\u0940\u0902\u091a\u0947\u0902 \u0914\u0930 \u091b\u094b\u0921\u093c\u0947\u0902"
  ],
  [
    "Download Public Key (.pub)",
    "\u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902 (.pub)"
  ],
  [
    "Recipient Public Key (.pub)",
    "\u092a\u094d\u0930\u093e\u092a\u094d\u0924\u0915\u0930\u094d\u0924\u093e \u0915\u0940 \u092a\u092c\u094d\u0932\u093f\u0915 \u0915\u0941\u0902\u091c\u0940 (.pub)"
  ],
  [
    "One encrypted vault file",
    "\u090f\u0915 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u0935\u0949\u0932\u094d\u091f \u092b\u093c\u093e\u0907\u0932"
  ],
  [
    "\ud83d\udd10 Encrypt & Download",
    "\ud83d\udd10 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0914\u0930 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  ],
  [
    "\ud83d\udd13 Decrypt & Download",
    "\ud83d\udd13 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0914\u0930 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  ],
  [
    "Private Key Password",
    "\u0928\u093f\u091c\u0940 \u0915\u0941\u0902\u091c\u0940 \u092a\u093e\u0938\u0935\u0930\u094d\u0921"
  ],
  [
    "Verify encrypted file",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 \u092b\u093c\u093e\u0907\u0932 \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0947\u0902"
  ],
  [
    "Zero-Knowledge Vault",
    "\u091c\u093c\u0940\u0930\u094b-\u0928\u0949\u0932\u0947\u091c \u0935\u0949\u0932\u094d\u091f"
  ],
  [
    "Encryption Password",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u093e\u0938\u0935\u0930\u094d\u0921"
  ],
  [
    "Decryption Password",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u093e\u0938\u0935\u0930\u094d\u0921"
  ],
  [
    "Server knows nothing",
    "\u0938\u0930\u094d\u0935\u0930 \u0915\u0941\u091b \u0928\u0939\u0940\u0902 \u091c\u093e\u0928\u0924\u093e"
  ],
  [
    "Download all as ZIP",
    "\u0938\u092d\u0940 ZIP \u0915\u0947 \u0930\u0942\u092a \u092e\u0947\u0902 \u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  ],
  [
    "No recent activity",
    "\u0939\u093e\u0932\u093f\u092f\u093e \u0915\u094b\u0908 \u0917\u0924\u093f\u0935\u093f\u0927\u093f \u0928\u0939\u0940\u0902"
  ],
  [
    "What is RSA-4096?",
    "RSA-4096 \u0915\u094d\u092f\u093e \u0939\u0948?"
  ],
  [
    "Choose a password",
    "\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u091a\u0941\u0928\u0947\u0902"
  ],
  [
    "Client-Side Only",
    "\u0915\u0947\u0935\u0932 \u0915\u094d\u0932\u093e\u0907\u0902\u091f-\u0938\u093e\u0907\u0921"
  ],
  [
    "Encrypt locally",
    "\u0932\u094b\u0915\u0932 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902"
  ],
  [
    "Upload anywhere",
    "\u0915\u0939\u0940\u0902 \u092d\u0940 \u0905\u092a\u0932\u094b\u0921 \u0915\u0930\u0947\u0902"
  ],
  [
    "Verify integrity",
    "\u0905\u0916\u0902\u0921\u0924\u093e \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0947\u0902"
  ],
  [
    "Encryption complete",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u0942\u0930\u094d\u0923"
  ],
  [
    "Decryption complete",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u0942\u0930\u094d\u0923"
  ],
  [
    "No file chosen",
    "\u0915\u094b\u0908 \u092b\u093c\u093e\u0907\u0932 \u0928\u0939\u0940\u0902 \u091a\u0941\u0928\u0940 \u0917\u0908"
  ],
  [
    "Encrypt files",
    "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902"
  ],
  [
    "Decrypt files",
    "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0947\u0902"
  ],
  [
    "Key Pair Mode",
    "\u0915\u0941\u0902\u091c\u0940-\u092f\u0941\u0917\u094d\u092e \u092e\u094b\u0921"
  ],
  [
    "Last activity:",
    "\u0905\u0902\u0924\u093f\u092e \u0917\u0924\u093f\u0935\u093f\u0927\u093f:"
  ],
  [
    "Drop files here",
    "\u092b\u093c\u093e\u0907\u0932\u0947\u0902 \u092f\u0939\u093e\u0901 \u091b\u094b\u0921\u093c\u0947\u0902"
  ],
  [
    "Decrypting\u2026",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026"
  ],
  [
    "Encrypting\u2026",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026"
  ],
  [
    "Processing\u2026",
    "\u092a\u094d\u0930\u094b\u0938\u0947\u0938 \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026"
  ],
  [
    "Choose File",
    "\u092b\u093c\u093e\u0907\u0932 \u091a\u0941\u0928\u0947\u0902"
  ],
  [
    "Select file",
    "\u092b\u093c\u093e\u0907\u0932 \u091a\u0941\u0928\u0947\u0902"
  ],
  [
    "Clear All",
    "\u0938\u092d\u0940 \u0938\u093e\u092b\u093c \u0915\u0930\u0947\u0902"
  ],
  [
    "\ud83d\udd12 Encrypt",
    "\ud83d\udd12 \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f"
  ],
  [
    "\ud83d\udd13 Decrypt",
    "\ud83d\udd13 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f"
  ],
  [
    "\ud83d\udd0d Verify",
    "\ud83d\udd0d \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0947\u0902"
  ],
  [
    "encryption",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928"
  ],
  [
    "encrypted",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921"
  ],
  [
    "decryption",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928"
  ],
  [
    "decrypted",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921"
  ],
  [
    "Support",
    "\u0938\u0939\u093e\u092f\u0924\u093e"
  ],
  [
    "Encrypt",
    "\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f"
  ],
  [
    "Decrypt",
    "\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f"
  ],
  [
    "Verify",
    "\u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0947\u0902"
  ],
  [
    "Password",
    "\u092a\u093e\u0938\u0935\u0930\u094d\u0921"
  ],
  [
    "Download",
    "\u0921\u093e\u0909\u0928\u0932\u094b\u0921"
  ]
];
  const DEC_FILE_FMT = "\u092b\u093c\u093e\u0907\u0932 {i}/{n} \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u2026";
  const ENC_FILE_FMT = "\u092b\u093c\u093e\u0907\u0932 {i}/{n} \u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u2026";
  const FILES_WORD_HI = "\u092b\u093c\u093e\u0907\u0932\u0947\u0902";

  const EXACT_HI_MAP = new Map(HI_PHRASES.map(([en, hi]) => [normKey(en), hi]));
  const SORTED_HI_PHRASES = [...HI_PHRASES].sort((a, b) => b[0].length - a[0].length);

  function translateString(str, lang) {
    if (typeof str !== "string" || normLang(lang) !== "hi") return str;
    const trimmed = str.trim();
    if (!trimmed) return str;
    const exact = EXACT_HI_MAP.get(normKey(trimmed));
    if (exact) return exact;

    const decFileMatch = trimmed.match(/^Decrypting file (\d+) of (\d+)$/i);
    if (decFileMatch) {
      return DEC_FILE_FMT.replace("{i}", decFileMatch[1]).replace("{n}", decFileMatch[2]);
    }
    const encFileMatch = trimmed.match(/^Encrypting file (\d+) of (\d+)$/i);
    if (encFileMatch) {
      return ENC_FILE_FMT.replace("{i}", encFileMatch[1]).replace("{n}", encFileMatch[2]);
    }

    let out = str;
    for (const [en, hi] of SORTED_HI_PHRASES) {
      const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const isSingleWord = /^[A-Za-z]+$/.test(en);
      const rx = new RegExp(isSingleWord ? "\\b" + escaped + "\\b" : escaped, "gi");
      out = out.replace(rx, hi);
    }
    return out;
  }

  const origText = new WeakMap();
  const origPlaceholder = new WeakMap();
  let currentLang = "en";
  let currentTheme = "dark";
  let dynamicBusy = false;

  function safeGet(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch {}
  }

  function setManagedText(el, text) {
    if (!el) return;
    el.setAttribute("data-zkv-managed", "1");
    if (el.textContent !== text) el.textContent = text;
  }

  function setTrailingTextNode(el, text) {
    if (!el) return;
    el.setAttribute("data-zkv-managed", "1");
    const textNodes = [];
    for (let i = 0; i < el.childNodes.length; i++) {
      const node = el.childNodes[i];
      if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.trim()) {
        textNodes.push(node);
      }
    }
    if (textNodes.length > 0) {
      textNodes[textNodes.length - 1].nodeValue = " " + text;
      for (let i = 0; i < textNodes.length - 1; i++) textNodes[i].nodeValue = "";
    } else {
      el.appendChild(document.createTextNode(" " + text));
    }
  }

  function bindFilePickers() {
    document.querySelectorAll('input[type="file"]').forEach((input) => {
      if (input.dataset && input.dataset.zkvPickerBound === "1") return;
      if (input.hasAttribute && input.hasAttribute("hidden")) return;
      if (typeof input.closest === "function" && input.closest(".dropzone")) return;
      if (!input.parentNode) return;

      if (input.dataset) input.dataset.zkvPickerBound = "1";
      const wrap = document.createElement("span");
      wrap.className = "zkv-file-picker";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "secondary zkv-file-btn";
      btn.setAttribute("data-zkv-managed", "1");

      const status = document.createElement("span");
      status.className = "zkv-file-status";
      status.setAttribute("data-zkv-managed", "1");

      btn.addEventListener("click", (e) => {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        if (e && typeof e.stopPropagation === "function") e.stopPropagation();
        if (typeof input.click === "function") input.click();
      });
      input.addEventListener("change", () => syncFilePickers(currentLang));

      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(btn);
      wrap.appendChild(status);
      input.classList.add("zkv-sr-file");
      wrap.appendChild(input);
    });
  }

  function syncFilePickers(lang) {
    const l = normLang(lang || currentLang);
    document.querySelectorAll(".zkv-file-picker").forEach((wrap) => {
      const input = wrap.querySelector('input[type="file"]');
      const btn = wrap.querySelector(".zkv-file-btn");
      const status = wrap.querySelector(".zkv-file-status");
      if (!input || !btn || !status) return;

      btn.setAttribute("data-zkv-managed", "1");
      status.setAttribute("data-zkv-managed", "1");
      btn.textContent = FILE_LABELS[l].choose;

      const filesList = input.files ? Array.from(input.files) : [];
      if (filesList.length === 0) {
        status.textContent = FILE_LABELS[l].empty;
      } else if (filesList.length === 1) {
        status.textContent = filesList[0].name;
      } else {
        status.textContent = l === "hi" ? `${filesList.length} ${FILES_WORD_HI}` : `${filesList.length} files`;
      }
    });
  }

  function applyDecryptControls(lang) {
    const l = normLang(lang);
    document.querySelectorAll("button.clear").forEach((btn) => {
      setManagedText(btn, DECRYPT_I18N.clearBtn[l]);
    });

    const dec = document.querySelector("#decrypt");
    if (!dec) return;

    setManagedText(dec.querySelector("h2"), DECRYPT_I18N.heading[l]);
    setManagedText(dec.querySelector('label[for="dec-password"]'), DECRYPT_I18N.passLabel[l]);

    const pass = dec.querySelector("#dec-password");
    if (pass) {
      pass.setAttribute("data-zkv-managed", "1");
      pass.setAttribute("placeholder", DECRYPT_I18N.placeholder[l]);
    }

    setTrailingTextNode(dec.querySelector(".key-picker-label"), DECRYPT_I18N.keyHelper[l]);

    const dropzone = dec.querySelector(".dropzone");
    if (dropzone) dropzone.setAttribute("aria-label", DECRYPT_I18N.dropAria[l]);
    setManagedText(dec.querySelector(".dropzone strong"), DECRYPT_I18N.dropStrong[l]);
    setManagedText(dec.querySelector(".dropzone small"), DECRYPT_I18N.dropSmall[l]);
    setManagedText(dec.querySelector("#decrypt-btn"), DECRYPT_I18N.decryptBtn[l]);

    const progSpan = dec.querySelector("#dec-progress .progress-info span");
    if (progSpan) {
      const cur = (progSpan.textContent || "").trim();
      if (!cur || cur === DECRYPT_I18N.decrypting.en || cur === DECRYPT_I18N.decrypting.hi) {
        setManagedText(progSpan, DECRYPT_I18N.decrypting[l]);
      } else {
        setManagedText(progSpan, l === "hi" ? translateString(cur, "hi") : cur);
      }
    }
  }

  function translateTextNodes(rootEl, lang) {
    if (!rootEl) return;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const parent = node.parentElement;
      if (parent && parent.hasAttribute && parent.hasAttribute("data-zkv-managed")) continue;
      if (parent && (parent.tagName === "SCRIPT" || parent.tagName === "STYLE")) continue;

      if (!origText.has(node)) origText.set(node, node.nodeValue);
      const base = origText.get(node);
      const next = lang === "hi"
        ? (base.match(/^\s*/) || [""])[0] + translateString(base.trim(), "hi") + (base.match(/\s*$/) || [""])[0]
        : base;
      if (node.nodeValue !== next) node.nodeValue = next;
    }
  }

  function syncLanguageSelect() {
    const sel = document.querySelector("#language");
    if (!sel) return;
    sel.setAttribute("data-zkv-managed", "1");
    sel.value = currentLang;
  }

  function applyPrefs(theme, lang) {
    currentTheme = normTheme(theme);
    currentLang = normLang(lang);

    if (currentTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      document.body.classList.remove("dark");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      document.body.classList.add("dark");
    }
    safeSet("zkv-dark", currentTheme === "dark" ? "true" : "false");
    document.documentElement.setAttribute("lang", currentLang);

    syncLanguageSelect();
    bindFilePickers();
    applyDecryptControls(currentLang);
    syncFilePickers(currentLang);
    translateTextNodes(document.body, currentLang);

    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((el) => {
      if (el.hasAttribute && el.hasAttribute("data-zkv-managed")) return;
      if (!origPlaceholder.has(el)) {
        origPlaceholder.set(el, el.getAttribute("placeholder") || "");
      }
      const base = origPlaceholder.get(el);
      el.setAttribute("placeholder", currentLang === "hi" ? translateString(base, "hi") : base);
    });
  }

  function resolveInitialTheme() {
    const saved = safeGet("vault_theme");
    if (saved === "light" || saved === "dark") return saved;
    return safeGet("zkv-dark") === "false" ? "light" : "dark";
  }

  function resolveInitialLang() {
    const saved = safeGet("vault_lang");
    if (saved) return normLang(saved);
    return normLang(document.documentElement.getAttribute("lang"));
  }

  function onMessage(event) {
    if (event.origin !== window.location.origin) return;
    if (!event.data || event.data.type !== "ZKV_PREFS") return;
    const nextTheme =
      event.data.theme === "light" || event.data.theme === "dark"
        ? event.data.theme
        : currentTheme;
    const nextLang =
      typeof event.data.lang === "string" && event.data.lang.trim()
        ? normLang(event.data.lang)
        : currentLang;
    safeSet("vault_theme", nextTheme);
    safeSet("vault_lang", nextLang);
    applyPrefs(nextTheme, nextLang);
  }

  function observeDynamicOutputs() {
    if (typeof MutationObserver !== "function") return;
    const targets = document.querySelectorAll(
      "#enc-result, #dec-result, #verify-result, #enc-progress, #dec-progress, #key-status, #active-pub-status, #last-run"
    );
    if (!targets.length) return;
    const mo = new MutationObserver(() => {
      if (dynamicBusy || currentLang !== "hi") return;
      dynamicBusy = true;
      try {
        targets.forEach((el) => translateTextNodes(el, currentLang));
      } finally {
        dynamicBusy = false;
      }
    });
    targets.forEach((el) => mo.observe(el, { childList: true, subtree: true }));
  }

  function boot() {
    window.addEventListener("message", onMessage);
    window.addEventListener("storage", (ev) => {
      if (!ev.key || ev.key === "vault_lang" || ev.key === "vault_theme") {
        applyPrefs(resolveInitialTheme(), resolveInitialLang());
      }
    });
    const langSel = document.querySelector("#language");
    if (langSel && (!langSel.dataset || langSel.dataset.zkvLangBound !== "1")) {
      if (langSel.dataset) langSel.dataset.zkvLangBound = "1";
      langSel.addEventListener("change", () => {
        const nextLang = normLang(langSel.value);
        safeSet("vault_lang", nextLang);
        applyPrefs(currentTheme, nextLang);
      });
    }
    document.querySelectorAll("[data-tab], .tab").forEach((el) => {
      el.addEventListener("click", () => syncFilePickers(currentLang));
    });

    applyPrefs(resolveInitialTheme(), resolveInitialLang());
    observeDynamicOutputs();

    if (window.parent && window.parent !== window && typeof window.parent.postMessage === "function") {
      try {
        window.parent.postMessage({ type: "ZKV_READY" }, window.location.origin);
      } catch {}
    }
  }

  window.__zkvSyncFilePickers = () => syncFilePickers(currentLang);
  window.__zkvI18n = {
    normLang,
    translateString,
    applyPrefs,
    syncFilePickers,
    getLang: () => currentLang,
    getTheme: () => currentTheme,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
