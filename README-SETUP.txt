# Kitty's Virtual Fitting Room – backend setup

This package contains the Kitty's Closet UI plus a Vercel serverless API route (`/api/tryon`) that calls the public IDM-VTON Hugging Face Space. The Hugging Face token is kept on the server; it is never embedded in the HTML.

## Required one-time setup

1. Create a Hugging Face account and accept the model/Space terms for `yisol/IDM-VTON`.
2. Create a Hugging Face **Read** token: https://huggingface.co/settings/tokens
3. Deploy this folder to Vercel (the folder containing `index.html`, `api/`, `package.json`, and `vercel.json`).
4. In Vercel → Project → Settings → Environment Variables, add:
   - Name: `HF_TOKEN`
   - Value: your Hugging Face read token
   - Environments: Production, Preview (as desired)
5. Redeploy.

Do not put the HF token in `index.html`, Supabase, or any client-side code.

## Notes and limitations

- This is an experimental integration against the IDM-VTON Gradio `/tryon` endpoint.
- IDM-VTON processes one garment image per inference. The API applies selected garments sequentially (maximum 3); multi-piece results can drift or look imperfect. A dress or one garment is the most reliable first test.
- Hugging Face ZeroGPU has daily free quotas and queueing; availability and quotas can change. This is not unlimited or guaranteed.
- The original IDM-VTON model has a non-commercial license. Use only for personal, non-commercial testing unless you have the necessary rights.
- The serverless function has a 60-second execution limit in this Vercel config. If the Space queue takes longer, the request may time out; a production-grade implementation would use an asynchronous job/status flow.


Build configuration correction: removed the invalid `functions` glob. Vercel auto-detects `api/tryon.js` from the `api` directory. On Hobby, execution duration may be limited; long GPU queues can time out.

FASHN VTON v1.5 integration update:
- API now connects to the official `fashn-ai/fashn-vton-1.5` Hugging Face Space and calls `/try_on`.
- Uses one garment per inference during the first validation pass (tops, bottoms, one-pieces).
- Garment photo type is set to `flat-lay`, appropriate for closet product photos.
- Existing HF_TOKEN is reused; no paid API key is required. Hugging Face GPU availability/queue and quotas may vary.
- The model supports flat-lay garments and is maskless, but body-shape preservation can still be imperfect.
