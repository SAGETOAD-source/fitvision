"use strict";
const {chromium} = require("playwright");
const {createHash} = require("node:crypto");
const {readFile,writeFile} = require("node:fs/promises");
const assert = require("node:assert/strict");
const [origin="http://127.0.0.1:3481", media="./fixture.webm", result="./recovery-result.json", commit="unknown"] = process.argv.slice(2);
assert.match(new URL(origin).hostname,/^(localhost|127\.0\.0\.1)$/,"Run against a local build only");
const path = "/__qa_in_memory_fixture.webm";
const hintCopy = "Step back — keep your full body in frame";
const countSel = "[data-testid=live-rep-count]";
const evidence = { commit, checkedAt: new Date().toISOString(), scenario: "Built FitVision application with real MediaPipe model and gated virtual camera; fixture -> sustained blank -> held same standing sample. No camera frames, geometry, names, or footage included in evidence.", states:[], pageErrors:0 };
async function poll(page, check, timeoutMs = 45000) {
  const end = Date.now()+timeoutMs;
  for (;;) {
    if (await page.evaluate(check)) return;
    if (Date.now() >= end) throw new Error("Timed out waiting for a specific virtual-camera test state.");
    await new Promise(r=>setTimeout(r,70));
  }
}
async function main(){
  let browser;
  try {
    const body = await readFile(media);
    evidence.fixtureSha256 = createHash("sha256").update(body).digest("hex");
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_BIN || "/usr/bin/chromium",headless:true,args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"]});
    const context = await browser.newContext({viewport:{width:970,height:780},reducedMotion:"reduce"});
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(origin).origin) return route.abort();
      if (url.pathname === path) return route.fulfill({status:200,body,contentType:"video/webm"});
      return route.continue();
    });
    page.on("pageerror", ()=>evidence.pageErrors++);
    await page.addInitScript(({path,hintCopy,countSel}) => {
      if (!navigator.mediaDevices) return;
      let cameraRequests=0;
      let fixture;
      let mode="boot";
      let tick;
      let everFaulted=false;
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        cameraRequests++;
        if (constraints.audio) throw new Error("QA video-only");
        fixture = document.createElement("video");
        fixture.src = path; fixture.muted=true; fixture.playsInline=true; fixture.playbackRate=0.45;
        await new Promise((resolve,reject)=>{
          fixture.addEventListener("loadeddata",resolve,{once:true});
          fixture.addEventListener("error",reject,{once:true});
        });
        const canvas = document.createElement("canvas");
        canvas.width=fixture.videoWidth; canvas.height=fixture.videoHeight;
        const ctx=canvas.getContext("2d",{alpha:false});
        mode="standing";
        const paint=()=>{ if(mode==="blank"){ctx.fillStyle="#171a16";ctx.fillRect(0,0,canvas.width,canvas.height);}else {ctx.drawImage(fixture,0,0);} };
        paint();
        const stream=canvas.captureStream(30);
        clearInterval(tick);
        tick=setInterval(()=>{try {paint()}catch {everFaulted=true;}},34);
        return stream;
      };
      window.qaCapture={
        play:async()=>{mode="playing";await fixture.play();},
        hold:()=>{fixture.pause();mode="standing";},
        blank:()=>{mode="blank";},
        restore:()=>{mode="standing";},
        sample:()=>{
          const div=document.querySelector(countSel);
          return {mode,cameraRequests,mediaFaulted:everFaulted, elapsedMs:Math.round(performance.now()), outputSeconds:Number(document.querySelector("video")?.currentTime?.toFixed(2) ?? 0), phase:div?.previousElementSibling?.textContent?.trim() ?? "", fixtureSeconds:fixture?Number(fixture.currentTime.toFixed(3)):0, count:div?Number(div.textContent):null, hint:[...document.querySelectorAll("[role=status]")].some(el=>el.textContent?.includes(hintCopy)), feedback:document.querySelector("[data-testid=live-feedback-pill]")?.textContent?.trim()??null};
        }
      };
    },{path,hintCopy,countSel});
    const log = async (label) => {
      const state = await page.evaluate(()=>window.qaCapture.sample());
      evidence.states.push({label,...state}); 
      console.log(JSON.stringify(evidence.states.at(-1)));
      return state;
    };
    await page.goto(new URL("/workout?exercise=squat&setup=1",origin).href);
    await page.getByRole("button",{name:"Start camera",exact:true}).waitFor();
    assert.equal((await log("setup-before-consent")).cameraRequests,0);
    await page.getByRole("button",{name:"Start camera",exact:true}).click();
    await poll(page,()=>window.qaCapture.sample().count===0 && window.qaCapture.sample().mode==="standing");
    await log("workout-ready");
    await page.evaluate(()=>window.qaCapture.play());
    let acquisition = false;
    for (let i=0;i<42;i++) {
      const s=await page.evaluate(()=>{const s=window.qaCapture.sample();if(s.count===1&&!s.hint)window.qaCapture.hold();return s;});
      if(i%3===0)evidence.states.push({label:"seeking-first-count",...s});
      if(s.count===1&&!s.hint){acquisition=true;break;}
      await new Promise(r=>setTimeout(r,700));
    }
    assert.equal(acquisition,true,"Could not count one real fixture rep; inspect observations.");
    const afterRep=await log("standing-after-real-rep");
    assert.equal(afterRep.count,1);
    await page.evaluate(()=>window.qaCapture.blank());
    await page.getByText(hintCopy,{exact:true}).waitFor({state:"visible",timeout:12000});
    const blank=await log("blank-raised-hint");
    assert.equal(blank.count,1);
    if (process.env.EXPECT_CLEAR_CUE === "1") assert.equal(blank.feedback,null);
    await page.waitForTimeout(1500);
    assert.equal((await log("blank-held")).count,1);
    assert.equal(evidence.states.at(-1).hint,true);
    await page.evaluate(()=>window.qaCapture.restore());
    await page.getByText(hintCopy,{exact:true}).waitFor({state:"hidden",timeout:16000});
    const restored=await log("standing-cleared-hint");
    assert.equal(restored.count,1);
    if (process.env.EXPECT_CLEAR_CUE === "1") assert.equal(restored.feedback,null);
    await page.waitForTimeout(2000);
    const end=await log("standing-held-no-phantom-count");
    assert.equal(end.count,1);assert.equal(end.hint,false);assert.equal(end.cameraRequests,1);assert.equal(end.mediaFaulted,false);
    evidence.pass=true;
  }catch(e){
    evidence.pass=false;
    evidence.failure={name:e.name,message:e.message.split("\n").slice(0,2).join(" ")};
    process.exitCode=1;
  }finally{
    if(browser) await browser.close();
    await writeFile(result,JSON.stringify(evidence,null,2)+"\n");
    console.log(evidence.pass ? "PASS: full-frame recovery, one count preserved" : evidence.failure);
  }
}
main();
