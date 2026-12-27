// Tashqi kutubxonalar o'rniga soxta nusxalar. Testlar haqiqiy Gemini yoki Firebase'ga ulanmaydi.
const stubs = {
  "react": `
export const useState=()=>{};export const useEffect=()=>{};export const useCallback=(f)=>f;
`,
  "express": `
const e=()=>{const routes=[],uses=[];const app={routes,uses,set(){},use(...a){uses.push(a.length)},listen(p,h,cb){globalThis.APP=app;cb()}};
for(const m of ["get","post","put","delete"])app[m]=(p,...h)=>routes.push([m,p,h]);return app};
e.json=()=>"json";e.static=()=>"static";export default e;
`,
  "multer": `
const m=()=>({single:()=>(req,res,next)=>next()});m.memoryStorage=()=>({});export default m;
`,
  "mammoth": `
export default {extractRawText:async()=>({value:"Matn. Matn ikki."})};
`,
  "vite": `
export const createServer=async()=>({middlewares:"vite"});
`,
  "dotenv/config": `
export {};
`,
  "@google/genai": `
// So'rov matnida "XATO" bo'lsa AI xatosi qaytadi. Haqiqiy API chaqirilmaydi.
const answer = JSON.stringify({ ok: 1, results: [{ originalSentence: "a" }] });

export class GoogleGenAI {
  constructor() {
    this.interactions = {
      create: async (params) => {
        if (JSON.stringify(params).includes("XATO")) {
          throw Object.assign(new Error("boom"), { status: 400 });
        }
        return (async function* () {
          yield { event_type: "step.delta", delta: { type: "text", text: answer } };
        })();
      },
    };
    this.models = { generateContent: async () => ({ text: answer }) };
  }
}
export const ThinkingLevel = {};
export const Type = { OBJECT: "o", STRING: "s", ARRAY: "a", NUMBER: "n", INTEGER: "i", BOOLEAN: "b" };
`,
  "firebase-admin/app": `
export const getApps = () => [];
export const getApp = () => ({});
export const initializeApp = () => ({});
`,
  "firebase-admin/auth": `
// Token matni = foydalanuvchi: "admin..." admin, "un..." tasdiqlanmagan pochta.
export const getAuth = () => ({
  verifyIdToken: async (token) => ({
    uid: token,
    email: token.startsWith("admin") ? "fmaxmudov465@gmail.com" : token + "@test.uz",
    email_verified: !token.startsWith("un"),
  }),
});
`,
  "firebase-admin/firestore": `
export const getFirestore = () => {
  throw new Error("testda Firestore yo'q");
};
`,
};

export async function resolve(specifier, context, next) {
  if (specifier in stubs) return { url: `stub:${specifier}`, shortCircuit: true };
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url.startsWith("stub:")) {
    return { format: "module", source: stubs[url.slice(5)], shortCircuit: true };
  }
  return next(url, context);
}
