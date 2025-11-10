# 🔧 Troubleshooting Guide

## Common Errors and Solutions

### Error: "Could not establish connection. Receiving end does not exist."

**What it means:**
The side panel is trying to communicate with the content script, but it hasn't been loaded on the page yet.

**Why it happens:**
- You opened the side panel before the page fully loaded
- You're on a protected page (like chrome:// or extension pages)
- The content script failed to inject
- Page was refreshed while side panel was open

**✅ Solutions:**

#### Solution 1: Refresh the Page (Easiest)
```
1. Keep the side panel open
2. Press F5 or click refresh on the webpage
3. Wait for page to load completely
4. Try again
```

#### Solution 2: Close and Reopen Side Panel
```
1. Close the side panel
2. Wait for page to load completely
3. Click extension icon to reopen side panel
4. Try again
```

#### Solution 3: Use on Regular Websites Only
```
❌ Won't work on:
   - chrome://extensions/
   - chrome://settings/
   - chrome://anything
   - Chrome Web Store
   - Extension pages

✅ Works on:
   - Regular websites (google.com, github.com, etc.)
   - HTTP/HTTPS pages
   - Any normal website
```

#### Solution 4: Reload Extension (If Above Don't Work)
```
1. Go to chrome://extensions/
2. Find "Browser Agent - AI HTML Assistant"
3. Click reload icon (🔄)
4. Navigate to a regular website
5. Try again
```

---

### Error: "Cannot access this page. Try a regular website instead."

**What it means:**
You're trying to use the extension on a protected page.

**Solution:**
Navigate to a regular website like:
- https://github.com
- https://news.ycombinator.com
- https://developer.mozilla.org
- Any normal website!

---

### Error: "API key not configured"

**What it means:**
You haven't added your OpenAI API key yet.

**Solution:**
```
1. Click "⚙️ Settings" tab in side panel
2. Paste your OpenAI API key
3. Click "Save Settings"
4. Try again
```

Get API key: https://platform.openai.com/api-keys

---

### Error: "Failed to load page analyzer. Please refresh the page and try again."

**What it means:**
The content script couldn't be injected into the page.

**Solutions:**

1. **Refresh the page**
   - Press F5
   - Wait for full load
   - Try again

2. **Check page permissions**
   - Make sure it's a regular website (not chrome://)
   - Some sites block extensions

3. **Reload extension**
   - chrome://extensions/ → 🔄
   - Try again

---

### Inspect Mode Not Working

#### Issue: No blue highlight when hovering

**Solutions:**

1. **Refresh the page**
   ```
   F5 → Wait → Click "Start Inspecting" again
   ```

2. **Check you clicked "Start Inspecting"**
   ```
   Button should be red and say "Stop Inspecting"
   ```

3. **Make sure content script is loaded**
   ```
   Refresh page → Wait 2 seconds → Try again
   ```

4. **Try a different element**
   ```
   Some elements are hard to hover
   Try a button or heading instead
   ```

#### Issue: Click doesn't register

**Solutions:**

1. **Wait for blue highlight first**
   ```
   Hover until you see the blue border
   Then click
   ```

2. **Click directly on the element**
   ```
   Not outside it
   Not on empty space
   On the highlighted area
   ```

3. **Check side panel is still open**
   ```
   If it closed, reopen it
   Inspect mode should still be active
   ```

---

### Chat Mode Errors

#### "Error: Failed to analyze page"

**Solutions:**

1. **Check API key**
   - Settings → Verify API key
   - Test connection

2. **Check OpenAI credits**
   - Visit: platform.openai.com/account/billing
   - Make sure you have credits

3. **Check internet connection**
   - Make sure you're online
   - Try a simple question first

4. **Try simpler question**
   - Instead of: "Analyze everything"
   - Try: "What is the page title?"

---

### Side Panel Won't Open

#### Issue: Clicking icon does nothing

**Solutions:**

1. **Check Chrome version**
   ```
   chrome://settings/help
   Must be Chrome 114 or higher
   ```

2. **Reload extension**
   ```
   chrome://extensions/ → Find Browser Agent → Click 🔄
   ```

3. **Check for errors**
   ```
   chrome://extensions/
   → Click "Errors" button on extension
   → Share any errors you see
   ```

4. **Reinstall extension**
   ```
   chrome://extensions/
   → Remove extension
   → Load unpacked again
   ```

#### Issue: Side panel opens but is blank

**Solutions:**

1. **Check browser console**
   ```
   Right-click in side panel → Inspect
   → Look for errors in console
   ```

2. **Reload extension**
   ```
   chrome://extensions/ → 🔄
   ```

3. **Clear extension storage**
   ```
   F12 in side panel
   → Application tab
   → Storage → Clear
   → Reload extension
   ```

---

### API Errors

#### "API request failed"

**Check these in order:**

1. **API Key valid?**
   ```
   Settings → API key should start with "sk-"
   Click "Test Connection"
   ```

2. **Have credits?**
   ```
   Visit: platform.openai.com/account/billing
   Check usage and credits
   ```

3. **Correct model?**
   ```
   Settings → Try GPT-3.5 Turbo (cheaper)
   Then try GPT-4 Turbo
   ```

4. **Rate limited?**
   ```
   Wait 1 minute
   Try again
   ```

#### "Network error"

**Solutions:**

1. **Check internet**
   - Make sure you're online
   - Try loading openai.com

2. **Check firewall**
   - Corporate firewall might block
   - Try different network

3. **VPN issues**
   - Some VPNs cause problems
   - Try without VPN

---

## Quick Diagnostic Checklist

When something doesn't work, check these:

### ✅ Extension Status
- [ ] Extension is enabled (chrome://extensions/)
- [ ] No errors shown
- [ ] Chrome version 114+

### ✅ Page Status
- [ ] On a regular website (not chrome://)
- [ ] Page fully loaded
- [ ] No site-specific blocking

### ✅ Side Panel
- [ ] Opens when clicking icon
- [ ] Shows all 3 tabs
- [ ] No blank screens

### ✅ Settings
- [ ] API key configured
- [ ] API key starts with "sk-"
- [ ] Connection test passes
- [ ] Have OpenAI credits

### ✅ Content Script
- [ ] Refresh page if needed
- [ ] Wait for full page load
- [ ] Try on different website

---

## Emergency Reset

If nothing works, do a complete reset:

```
1. chrome://extensions/
2. Remove "Browser Agent" extension
3. Close all Chrome windows
4. Reopen Chrome
5. chrome://extensions/
6. Enable "Developer mode"
7. Click "Load unpacked"
8. Select extension folder
9. Click extension icon
10. Add API key in Settings
11. Visit regular website (e.g., github.com)
12. Try again
```

---

## Still Having Issues?

### Get Help

1. **Check browser console**
   ```
   F12 → Console tab
   Look for red errors
   Screenshot them
   ```

2. **Check extension console**
   ```
   chrome://extensions/
   → Click "Errors" on Browser Agent
   Screenshot any errors
   ```

3. **Check side panel console**
   ```
   Right-click in side panel → Inspect
   → Console tab
   Screenshot errors
   ```

4. **Try these test cases**
   ```
   Test 1: Visit github.com → Open side panel → Chat: "What is this page?"
   Test 2: Visit news.ycombinator.com → Inspect mode → Click logo
   Test 3: Settings → Test Connection
   ```

---

## Known Limitations

### Pages that won't work:
- ❌ chrome:// pages (browser internals)
- ❌ chrome-extension:// pages
- ❌ Chrome Web Store
- ❌ Some sites with strict CSP
- ❌ Local files (file://)

### Features that need internet:
- ✅ Chat mode (uses OpenAI API)
- ✅ Inspect AI analysis (uses OpenAI API)
- ❌ Basic inspect data (works offline)

### Browser requirements:
- ✅ Chrome 114+
- ✅ Edge 114+
- ✅ Brave (latest)
- ❌ Firefox (not supported)
- ❌ Safari (not supported)

---

## Prevention Tips

### Best Practices:

1. **Always use on regular websites**
   - Not chrome:// pages
   - Not extension pages

2. **Wait for page to load**
   - Let page fully load
   - Then use extension

3. **Keep side panel open**
   - It's designed to stay open
   - No need to close it

4. **Refresh if stuck**
   - Simple refresh often fixes issues
   - F5 → Try again

5. **Check API credits regularly**
   - Monitor usage
   - Add credits before running out

---

## Success Indicators

You'll know everything is working when:

✅ **Side Panel**
- Opens when clicking icon
- Docked to right side
- Shows Chat, Inspect, Settings tabs

✅ **Chat Mode**
- Can type questions
- Gets AI responses
- Shows thinking animation

✅ **Inspect Mode**
- "Start Inspecting" button works
- Hovering shows blue highlight
- Clicking shows element details
- AI analysis appears

✅ **No Errors**
- No console errors
- No "connection" errors
- API calls succeed

---

**Most common fix: Refresh the page! 🔄**

Simple but effective. When in doubt, F5 it out! ✨
