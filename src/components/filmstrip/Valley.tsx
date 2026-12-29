// A small two-ink landscape. The live page and its film frame share this plate.
// The sky is intentionally unprinted so the first CSS edit is immediately visible.
export default function Valley() {
  return (
    <>
      <pattern id="ag-tone" width="4.7" height="4.7" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
        <circle cx="2" cy="2" r=".98" fill="currentColor" />
      </pattern>
      <pattern id="ag-hatch" width="4.4" height="9.3" patternUnits="userSpaceOnUse" patternTransform="rotate(33)">
        <path d="M2.3 0V9.3" stroke="currentColor" strokeWidth=".93" />
      </pattern>
      <symbol id="ag-kathmandu" viewBox="0 0 400 254">
        <path fill="url(#ag-tone)" opacity=".25" d="M0 0H400V56Q280 25 212 56T0 42Z" />
        <path fill="var(--cloud, #fff8e2)" d="M-9 79Q9 71 38 71Q53 55 74 66Q103 66 118 78L82 77L72 80H-9ZM222 88Q238 83 261 84Q282 71 297 80Q311 79 323 89L279 88L265 90Z" />
        <circle cx="270" cy="73" r="43" fill="var(--sun, #df3e20)" />
        <path fill="var(--cloud, #fff8e2)" d="M267 58L296 55Q324 33 347 54Q379 52 418 61L359 60L341 63Z" />
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <path strokeWidth="2" d="M141 50q7-2 12 5q0-7 9-9m13-17q4-1 8 4q0-5 6-6m-8 36q5-2 8 3q1-5 6-6" />
          <path opacity=".54" strokeWidth="1.4" d="M287 68h42m-19 4h8M69 84h31m-61-7h22m-3 10h19m270-21h39" />
        </g>
        <path d="M-8 142 56 100 68 106 96 78 122 99 132 93 164 111 184 93 199 98 254 126 312 93 321 99 366 63 410 98V229H-8Z" fill="var(--cloud, #fff8e2)" stroke="currentColor" strokeWidth="1.3" />
        <path fill="url(#ag-hatch)" d="M-8 143 56 101 43 123 69 106 97 78 87 105 102 93 84 119 130 93 123 117 155 106 162 111 185 93 165 124 202 100 262 135 313 93 295 125 365 63 342 108 365 86 375 94 383 79 414 112V177H-8Z" />
        <path fill="currentColor" opacity=".32" d="M0 145 33 136 67 149 98 133 118 139 142 121 182 141 207 134 224 145 279 123 297 128 338 110 400 137V230H0Z" />
        <path fill="var(--cloud, #fff8e2)" d="M0 137Q87 121 164 156Q223 156 270 139Q343 110 400 132V254H0Z" />
        <path d="M0 137Q87 121 164 156Q223 156 270 139Q343 110 400 132V254H0Z" fill="url(#ag-tone)" />
        <g fill="currentColor">
          <path opacity=".47" d="M0 156H34V173H51V159H62V165H73V156H81V143H91V154H101V165H128V171H157V164H190V178H216V170H228V160H245V165H264V146H280V151H298V142H308V154H336V138H364V140H400V254H0Z" />
          <path d="M0 181H43V192H96V170H128V178H148V200H171V183H195V202H219V189H235V177H251V184H261V171H269V200H297V175H365V180H400V254H0Z" />
          <path d="M60 186V139H49L45 135Q78 128 83 111Q94 128 121 132L114 137H105V184ZM79 108 83 96 86 108Z" />
          <path d="M38 169Q72 160 80 143Q96 157 120 160L112 165H103L100 185H59L55 174H43Z" stroke="var(--cloud, #fff8e2)" strokeWidth="2.2" />
          <path d="M255 204Q284 155 313 156T373 204Z" fill="var(--cloud, #fff8e2)" stroke="currentColor" strokeWidth="2.6" />
          <path d="M253 205Q272 172 303 161Q282 179 284 205Z" fill="url(#ag-hatch)" />
          <path d="M299 162V137H325V162L312 159ZM300 135 308 106H315L325 135ZM300 104 311 98 323 104ZM308 97 312 85 315 97Z" />
          <path d="M-8 221 64 201 142 210 178 216 261 208 308 198 356 208 407 187V264H-8Z" />
        </g>
        <g stroke="var(--cloud, #fff8e2)" strokeLinecap="round" fill="none">
          <path d="M307 111H316M306 116H318M305 122H320M304 128H321M303 143q4-2 7 0m4 0q4-2 7 0M303 148q4 3 7-1m4 0q3 3 7 1M312 152l1 3M63 142h35m-33 3v3m5-3v2m22-2v4m5-4v5" strokeWidth="1.9" />
          <path strokeDasharray="3 6" strokeWidth="3.6" d="M10 192H29m41-16h18m15 1h16m10 11h13m16 23h11m9-22h13m-13 8h13m37 0h21m-10-12h10m106 4h18m-11 7h26m-88 15h40m-53 7h42m-180 12h41m4-9h37" />
        </g>
        <g stroke="currentColor" strokeWidth="1.9" fill="none">
          <path d="M-6 59Q133 135 311 95Q353 118 411 104" />
          <path d="M-2 23Q55 71 124 90M-2 45Q43 79 125 91" />
        </g>
        <path d="M10 67 18 70 15 87 7 83ZM46 81 54 83 51 101 43 98ZM95 96 104 97 103 113 93 112ZM148 103 157 104 156 120 147 120ZM197 105 206 105 206 121 198 122ZM250 102 259 101 260 118 251 119ZM343 106 351 107 349 124 341 122ZM380 107 389 106 389 122 381 124Z" fill="var(--sun, #df3e20)" />
        <path d="M27 74 36 78 33 95 23 91ZM64 87 74 89 71 107 61 104ZM79 91 89 93 87 110 77 108ZM114 99 124 100 121 116 111 115ZM131 101 140 103 139 119 129 117ZM166 104 175 105 175 122 165 121ZM181 105H190V121H180ZM215 105H225V121H216ZM232 104 242 103 243 120 233 121ZM269 100 279 98 280 115 270 117ZM287 99 296 97 298 112 289 114ZM325 101 334 104 331 119 322 116ZM362 107H371V123H361Z" fill="currentColor" />
        <path d="M0 243 75 216 148 232 207 224 229 232 335 222 400 203" fill="none" stroke="var(--cloud, #fff8e2)" opacity=".6" strokeWidth="1.5" />
      </symbol>
    </>
  );
}
