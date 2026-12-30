Kitty's app – Closet Generator update

This version removes the Virtual Fitting Room and all FASHN/AI try-on backend files.
The Outfit Generator now includes an Outfit Studio:
- Generate outfit combinations from items saved in My Wardrobe.
- Choose a suggested outfit to load it into Outfit Studio.
- Add more items directly from My Wardrobe.
- Remove individual items or clear the current outfit.

Deploy:
1. Replace the files in the GitHub repository root with the contents of this folder.
2. Commit/push. Vercel will deploy the static app automatically.
3. No HF_TOKEN environment variable or AI backend is required for this version.

Existing Supabase configuration and the rest of Kitty's app are retained in index.html.
