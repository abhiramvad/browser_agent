#!/bin/bash

# Simple script to create placeholder icons for the browser extension
# This creates basic colored squares - replace with proper icons for production

echo "Creating placeholder icons..."

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick not found. Installing placeholder creation method..."

    # Alternative method using base64 encoded PNG
    # Creates a simple purple square

    # 16x16 purple square
    echo "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAF0lEQVR42mNk+M/wn4EIwDiqYdQAYjQAAL8xH7u7hcMOAAAAAElFTkSuQmCC" | base64 -d > extension/icons/icon16.png

    # 48x48 purple square
    echo "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAKElEQVR42u3BMQEAAADCoPVPbQZ/oAAAAAAAAAAAAAAAAABgMDxoAAEe2f4sAAAAAElFTkSuQmCC" | base64 -d > extension/icons/icon48.png

    # 128x128 purple square
    echo "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAPElEQVR42u3BAQEAAACCIP+vbkhAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4GcDKQABAfR3LwAAAABJRU5ErkJggg==" | base64 -d > extension/icons/icon128.png

    echo "✓ Created basic placeholder icons"
    echo ""
    echo "⚠️  These are just colored squares for testing."
    echo "   For a production extension, create proper icons with:"
    echo "   - A robot emoji 🤖 or AI symbol"
    echo "   - Your brand colors (purple #667eea)"
    echo "   - Clear and recognizable at small sizes"
    echo ""
    echo "   You can use tools like:"
    echo "   - Canva: https://www.canva.com"
    echo "   - Figma: https://www.figma.com"
    echo "   - IconScout: https://iconscout.com"
else
    # Create colored squares with ImageMagick
    convert -size 16x16 xc:#667eea extension/icons/icon16.png
    convert -size 48x48 xc:#667eea extension/icons/icon48.png
    convert -size 128x128 xc:#667eea extension/icons/icon128.png

    echo "✓ Created placeholder icons using ImageMagick"
    echo ""
    echo "⚠️  These are just colored squares for testing."
    echo "   Replace with proper icons for production."
fi

echo ""
echo "Icons created in: extension/icons/"
echo "You can now load the extension in Chrome!"
