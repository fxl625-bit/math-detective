/** A small illustrated harbor, drawn locally so the scene also works offline. */
export default function CaseHarbor() {
  return <svg aria-hidden="true" className="case-harbor" viewBox="0 0 680 300" preserveAspectRatio="xMaxYMax slice">
    <defs>
      <linearGradient id="bay-sky" x2="0" y2="1"><stop stopColor="#9ee0eb"/><stop offset=".72" stopColor="#e4f7e2"/></linearGradient>
      <linearGradient id="bay-water" x2="0" y2="1"><stop stopColor="#5ac8cc"/><stop offset="1" stopColor="#228ba4"/></linearGradient>
      <linearGradient id="bay-light"><stop stopColor="#d3f5ed"/><stop offset=".32" stopColor="#d3f5ed" stopOpacity=".94"/><stop offset=".77" stopColor="#d3f5ed" stopOpacity="0"/></linearGradient>
      <pattern id="bay-bricks" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 1H7M8 8H14" stroke="#cbaf8d" strokeWidth="2"/></pattern>
    </defs>
    <path fill="url(#bay-sky)" d="M0 0h680v300H0z"/>
    <circle className="harbor-glow" cx="588" cy="88" r="60" fill="#fffbcb" opacity=".5"/><circle cx="588" cy="88" r="45" fill="#ffdb77"/>
    <g className="harbor-clouds" fill="#fffdf0">
      <path d="M508 54q3-13 17-11 14-27 35-3 15-4 19 14z"/>
      <path d="M338 79q4-15 21-13 9-16 24-7 13-28 42 1 19-2 22 19z"/>
      <path d="M580 121q4-12 22-13 6-24 27-19 23-29 51-4v36z"/>
    </g>
    <g className="harbor-gulls" fill="none" stroke="#305f74" strokeWidth="2.8" strokeLinecap="round"><path d="M466 52q7 0 11 6 4-9 13-10m-44 22q6-1 9 4 4-7 10-7m47 16q5-1 8 3 3-6 8-6"/></g>
    <path fill="#8fcebd" d="M150 174q160-120 267-44t165 20q63-57 98-30v90H150z"/>
    <path fill="#589faf" d="M96 190q115-70 190-51t90 26q71-31 135 8 59 12 84-11t85-30v80H96z"/>
    <g fill="#ffe9aa" stroke="#477f92" strokeWidth="1.8">
      <path d="M341 197v-28l19-15 20 15v28zM378 197v-35l15-12 17 12v35zM409 197v-21l16-13 18 13v21z"/>
      <path fill="#ee8660" d="m338 170 22-18 22 18h-8l-14-11-14 11zm37-8 18-15 19 15h-7l-12-9-11 9zm31 15 19-17 21 17h-8l-13-9-12 9z"/>
      <path fill="#43798d" d="M356 196v-15h7v15m28-26h5v9h-5zm30 26v-11h5v11"/>
    </g>
    <path fill="url(#bay-water)" d="M0 192h680v108H0z"/>
    <path fill="#2d7680" d="M550 196q15-14 39-10l37-28 25-5 29 3v61l-47-10-24-6z"/>
    <path fill="#5fa66e" d="M582 184q3-13 24-12 23-8 36-6 24-11 38-5v23z"/>
    <g stroke="#244762" strokeWidth="2.6" strokeLinejoin="round">
      <path fill="#f9f6dc" d="M614 109h23l9 65h-44z"/>
      <path fill="url(#bay-bricks)" stroke="none" d="M614 109h23l9 65h-44z"/>
      <path fill="#e86749" d="m611 126 29-7 2 14-34 9zm-6 32 39-10 2 14-43 10z"/>
      <path fill="#264963" d="M620 174v-13q5-8 10 0v13zM606 105h38v6h-38z"/>
      <path fill="#ffd773" d="M614 87h22v18h-22z"/><path d="M625 86V65m-3 24v14m7-14v14" fill="none"/>
      <path fill="#e86647" d="m609 87 16-15 16 15zm16-22 17 4-17 4z"/>
    </g>
    <g fill="none" stroke="#c6fbeb" strokeWidth="3" strokeLinecap="round" opacity=".86">
      <path d="M341 211h26m29-6h71m103 6h22m-31 41h28m-262-7h52m247-18h20m-51 10h29m-54 35h18m-209-41h28"/>
    </g>
    <g className="case-boat" stroke="#276783" strokeWidth="2" strokeLinejoin="round"><path fill="#fbf9e6" d="m371 233 24-30v30z"/><path fill="#f79b4b" d="M399 212v21h15z"/><path fill="#ffefaa" d="M367 237h51l-9 9h-32z"/></g>
    <path d="M317 300q74-77 172-47t117-4q37-9 74 3v48z" fill="#408d70"/>
    <path d="M351 300q75-56 193-38t136-5v43z" fill="#8ac86b"/>
    <path d="M393 300q49-35 131-34 57 0 111 34z" fill="#f1d797"/>
    <path d="M670 300q-42-10-50-45 26 7 36 24-5-45 19-64l5 85z" fill="#257868"/>
    <path d="M0 0h680v300H0z" fill="url(#bay-light)"/>
  </svg>;
}
