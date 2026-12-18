Envelope Buddy
==============
How to try it on a computer:
1. Unzip this folder anywhere (for example, your Desktop).
2. Double-click index.html. It opens in your web browser.
3. Follow Penny through the 5 steps.

Privacy: everything happens inside your browser on this computer. No addresses or files are uploaded,
and nothing is saved unless you tick "Remember my addresses on this device".
"Erase everything" removes it all.

To use it on phones and tablets (and install it like an app), it needs to be put on a website. Your
addresses still never leave your device; the website only delivers the app itself.

Visit counter (optional, anonymous)
-----------------------------------
The app can count visits with GoatCounter (free for non-commercial use). It records how many visits there are,
roughly which country they come from, and which buttons are used (for example "print-envelopes" or "import-pdf").
It never receives names, addresses or file contents. It only runs once the app is on a website.

1. Go to https://www.goatcounter.com and click "Sign up".
2. Pick a code, for example "envelopebuddy". Your dashboard will then be at https://envelopebuddy.goatcounter.com
3. Open config.js (in this folder) with TextEdit or Notepad and put your code between the quotes:
     goatcounter: 'envelopebuddy'
   Save the file, then upload the updated folder to your website.
4. Visit https://YOURCODE.goatcounter.com to see the numbers.
To turn counting off, make the quotes empty again: goatcounter: ''
