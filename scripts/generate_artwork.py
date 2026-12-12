from pathlib import Path

OUT = Path('public/artwork')
OUT.mkdir(parents=True, exist_ok=True)

INK = '#20312F'
CREAM = '#F7EEDC'
PAPER = '#FFF9EE'
TEAL = '#0F514D'
TEAL_MID = '#176A63'
MINT = '#A7C4B5'
MINT_LIGHT = '#DCEAE3'
SAND = '#D7B56D'
SAND_LIGHT = '#EAD7AA'
ORANGE = '#D7824A'
YELLOW = '#E8B44F'
LEAF = '#6F956F'
LEAF_DARK = '#3F6B4F'
BLUE = '#5D8F9A'
BLUE_LIGHT = '#B8D5D5'
SNOW = '#EAF3EF'
BROWN = '#8A6045'
BRICK = '#B75B43'

def svg(body: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" role="img">
  <rect width="800" height="560" rx="18" fill="{CREAM}"/>
  <g fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    {body}
  </g>
</svg>
'''

def write(name: str, body: str) -> None:
    (OUT / f'{name}.svg').write_text(svg(body), encoding='utf-8')

write('african-elephant', f'''
  <circle cx="680" cy="96" r="42" fill="{YELLOW}"/>
  <path d="M0 420 C130 382 240 402 340 390 C455 376 590 380 800 420 V560 H0Z" fill="{SAND_LIGHT}" stroke="none"/>
  <path d="M0 452 C160 420 310 450 470 432 C590 420 700 425 800 448" stroke="{LEAF_DARK}" stroke-width="5"/>
  <path d="M120 410 V315 M148 415 V330 M126 338 C104 312 116 284 152 280 C184 278 206 292 220 316" fill="{BROWN}"/>
  <path d="M98 315 C75 275 82 231 125 216 C174 201 214 242 213 291 C212 330 188 354 150 350 C122 347 108 336 98 315Z" fill="{LEAF_DARK}"/>
  <ellipse cx="430" cy="355" rx="174" ry="111" fill="{BLUE}" />
  <circle cx="568" cy="320" r="74" fill="{BLUE}"/>
  <path d="M520 277 C476 242 446 264 448 315 C451 362 485 386 527 365 C546 355 553 336 552 318" fill="{BLUE_LIGHT}"/>
  <path d="M595 356 C624 369 636 401 631 438 C628 462 615 477 601 474 C589 472 587 458 595 448 C608 433 608 414 597 402" fill="{BLUE}" />
  <path d="M607 397 C624 408 632 426 628 445" stroke="{INK}" stroke-width="3"/>
  <path d="M365 420 V474 M470 425 V478 M492 422 V470" stroke="{INK}" stroke-width="18"/>
  <path d="M365 474 C357 482 360 492 373 492 H391 C398 490 400 482 393 474 M470 478 C461 487 465 496 479 496 H497 C505 493 506 485 499 477 M492 470 C485 480 490 490 503 490 H521 C529 487 530 480 523 472" fill="{BLUE}" stroke-width="4"/>
  <path d="M331 351 C303 331 284 345 283 378 C282 407 305 420 327 404" stroke="{TEAL_MID}" stroke-width="13"/>
  <circle cx="585" cy="306" r="7" fill="{INK}" stroke="none"/>
  <path d="M265 516 C320 506 352 518 382 532 M610 510 C650 500 696 505 736 520" stroke="{LEAF_DARK}" stroke-width="5"/>
''')

write('giant-panda', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="{MINT_LIGHT}" stroke="none"/>
  <path d="M0 470 C150 445 260 468 405 456 C560 444 690 454 800 472 V560 H0Z" fill="{SAND_LIGHT}" stroke="none"/>
  <g stroke="{LEAF_DARK}" stroke-width="8">
    <path d="M92 540 C104 420 80 280 128 100" />
    <path d="M188 540 C205 415 176 264 224 76" />
    <path d="M676 540 C650 401 688 240 638 92" />
    <path d="M590 540 C610 420 568 292 620 132" />
  </g>
  <g fill="{LEAF}" stroke="{INK}" stroke-width="4">
    <path d="M98 180 C56 170 38 132 58 102 C91 104 112 128 120 157Z"/>
    <path d="M116 245 C76 236 63 197 85 170 C113 177 128 205 134 230Z"/>
    <path d="M650 190 C608 180 590 142 610 112 C643 114 664 138 672 167Z"/>
    <path d="M622 270 C584 258 571 220 594 194 C622 202 635 230 640 255Z"/>
    <path d="M704 345 C664 336 648 300 670 272 C700 279 713 309 719 333Z"/>
  </g>
  <ellipse cx="397" cy="398" rx="147" ry="118" fill="{PAPER}"/>
  <circle cx="400" cy="270" r="110" fill="{PAPER}"/>
  <circle cx="334" cy="171" r="42" fill="{INK}"/>
  <circle cx="466" cy="171" r="42" fill="{INK}"/>
  <ellipse cx="354" cy="267" rx="27" ry="36" transform="rotate(-28 354 267)" fill="{INK}"/>
  <ellipse cx="446" cy="267" rx="27" ry="36" transform="rotate(28 446 267)" fill="{INK}"/>
  <circle cx="354" cy="265" r="8" fill="{PAPER}" stroke="none"/>
  <circle cx="446" cy="265" r="8" fill="{PAPER}" stroke="none"/>
  <ellipse cx="400" cy="310" rx="23" ry="16" fill="{INK}"/>
  <path d="M400 326 C380 343 365 342 355 331 M400 326 C420 343 435 342 445 331" stroke="{INK}" stroke-width="5"/>
  <path d="M316 375 C281 353 264 314 296 290 M484 375 C519 353 536 314 504 290" stroke="{INK}" stroke-width="15"/>
  <path d="M345 485 C366 501 380 506 400 506 C420 506 436 500 454 485" stroke="{INK}" stroke-width="12"/>
  <g fill="none" stroke="{LEAF_DARK}" stroke-width="7">
    <path d="M418 393 C468 372 493 340 535 326"/>
    <path d="M438 405 C488 399 526 380 556 350"/>
    <path d="M455 420 C502 422 536 414 580 388"/>
    <path d="M545 328 C557 307 575 290 602 282"/>
    <path d="M568 350 C582 326 602 312 631 305"/>
  </g>
''')

write('polar-bear', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#CFE4E2" stroke="none"/>
  <path d="M0 350 C114 322 213 344 300 318 C394 290 470 327 560 306 C650 285 725 304 800 282 V560 H0Z" fill="{BLUE}" stroke="none"/>
  <path d="M0 399 C120 367 234 394 347 365 C454 338 563 377 674 348 C719 336 759 340 800 350" stroke="{SNOW}" stroke-width="7" stroke="none"/>
  <path d="M94 358 C153 332 264 329 363 346 C382 400 330 440 241 443 C164 445 114 410 94 358Z" fill="{SNOW}"/>
  <path d="M158 350 C153 321 181 304 213 316 C239 326 243 350 228 363 C211 378 174 374 158 350Z" fill="{PAPER}"/>
  <path d="M211 358 C270 324 341 326 381 350 C410 369 395 401 358 397 C329 393 316 382 303 376 C276 393 239 388 211 358Z" fill="{PAPER}"/>
  <circle cx="231" cy="314" r="53" fill="{PAPER}"/>
  <circle cx="249" cy="313" r="48" fill="{PAPER}"/>
  <circle cx="267" cy="306" r="6" fill="{INK}" stroke="none"/>
  <path d="M287 315 C297 312 303 316 307 321 C301 327 294 328 287 324Z" fill="{INK}"/>
  <path d="M290 332 C299 338 305 338 312 333" stroke="{INK}" stroke-width="4"/>
  <path d="M203 300 C190 276 203 258 224 264 C241 268 247 283 243 300" fill="{PAPER}"/>
  <path d="M331 362 V412 M370 370 V414" stroke="{INK}" stroke-width="20"/>
  <path d="M331 414 C320 426 329 436 341 431 M370 414 C359 426 369 436 381 431" fill="{PAPER}"/>
  <path d="M381 354 C420 349 438 365 442 388" stroke="{INK}" stroke-width="12"/>
  <g fill="{PAPER}" stroke="{INK}" stroke-width="4">
    <circle cx="580" cy="228" r="34"/>
    <circle cx="632" cy="256" r="45"/>
    <circle cx="690" cy="216" r="28"/>
  </g>
  <g stroke="{PAPER}" stroke-width="5">
    <path d="M110 142 V176 M94 158 H126"/>
    <path d="M520 102 V142 M500 122 H540"/>
    <path d="M715 96 V128 M699 112 H731"/>
  </g>
''')

write('volcano', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#F0D2AD" stroke="none"/>
  <path d="M0 402 C170 370 312 407 468 386 C610 367 710 380 800 400 V560 H0Z" fill="{BLUE}" stroke="none"/>
  <path d="M84 438 C234 370 317 247 401 166 C493 262 576 376 735 445 C605 429 514 438 410 468 C302 442 204 430 84 438Z" fill="#72534B"/>
  <path d="M401 166 C371 205 376 230 391 254 C408 223 424 204 441 234 C450 207 439 185 401 166Z" fill="{BRICK}"/>
  <path d="M394 250 C364 276 342 306 329 338 C361 326 380 326 408 340 C424 305 433 276 425 247 C413 261 404 259 394 250Z" fill="{ORANGE}"/>
  <path d="M401 166 C426 124 455 107 487 96 C463 132 457 160 465 188 C438 171 419 176 401 166Z" fill="#DDD0BE" stroke="{INK}" stroke-width="4"/>
  <path d="M403 158 C438 133 470 127 510 127 C481 152 476 178 486 205 C457 179 429 173 403 158Z" fill="{SNOW}" stroke="{INK}" stroke-width="4"/>
  <g fill="{BRICK}" stroke="{INK}" stroke-width="3">
    <circle cx="484" cy="330" r="11"/>
    <circle cx="526" cy="358" r="8"/>
    <circle cx="564" cy="387" r="13"/>
    <circle cx="314" cy="374" r="9"/>
  </g>
  <path d="M104 486 C176 476 224 486 282 506 M654 484 C705 470 750 474 790 492" stroke="{LEAF_DARK}" stroke-width="6"/>
  <path d="M250 138 C286 115 334 113 370 126 M210 91 C244 70 284 71 315 84" stroke="{PAPER}" stroke-width="8" opacity=".8"/>
''')

write('rainforest', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#D7E4C9" stroke="none"/>
  <path d="M0 487 C125 456 240 474 376 456 C520 436 685 456 800 486 V560 H0Z" fill="{BROWN}" stroke="none"/>
  <g stroke="{INK}" stroke-width="4">
    <rect x="82" y="165" width="34" height="345" rx="12" fill="{BROWN}"/>
    <rect x="284" y="102" width="42" height="408" rx="14" fill="{BROWN}"/>
    <rect x="512" y="144" width="36" height="366" rx="12" fill="{BROWN}"/>
    <rect x="680" y="215" width="30" height="295" rx="10" fill="{BROWN}"/>
  </g>
  <g fill="{LEAF}" stroke="{INK}" stroke-width="4">
    <circle cx="110" cy="160" r="92"/>
    <circle cx="201" cy="197" r="78"/>
    <circle cx="305" cy="107" r="102"/>
    <circle cx="400" cy="188" r="88"/>
    <circle cx="526" cy="144" r="84"/>
    <circle cx="619" cy="191" r="95"/>
    <circle cx="718" cy="226" r="78"/>
  </g>
  <g fill="{MINT}" stroke="{INK}" stroke-width="4">
    <path d="M58 165 C12 151 -2 113 16 83 C54 86 77 113 83 145Z"/>
    <path d="M251 171 C204 161 187 122 207 91 C244 96 262 129 268 157Z"/>
    <path d="M475 179 C433 163 424 126 447 101 C475 111 489 140 492 165Z"/>
    <path d="M659 207 C620 192 610 155 633 130 C662 140 673 171 676 195Z"/>
  </g>
  <g fill="none" stroke="{BLUE}" stroke-width="5" opacity=".9">
    <path d="M45 50 L31 91"/>
    <path d="M151 32 L137 73"/>
    <path d="M260 50 L246 91"/>
    <path d="M383 37 L369 78"/>
    <path d="M599 45 L585 86"/>
    <path d="M735 55 L721 96"/>
  </g>
  <path d="M607 367 C562 342 551 306 576 282 C609 292 626 325 633 355Z" fill="{MINT}" stroke="{INK}" stroke-width="4"/>
  <circle cx="576" cy="397" r="34" fill="{ORANGE}"/>
  <circle cx="563" cy="390" r="5" fill="{INK}" stroke="none"/>
  <circle cx="589" cy="390" r="5" fill="{INK}" stroke="none"/>
  <path d="M563 410 C574 418 584 418 591 409" stroke="{INK}" stroke-width="4"/>
  <path d="M170 68 C212 40 270 42 302 66 C273 78 239 91 219 109 C205 91 188 79 170 68Z" fill="{YELLOW}" stroke="{INK}" stroke-width="4"/>
''')

write('ocean', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#BFDFDF" stroke="none"/>
  <path d="M0 221 C122 190 218 206 327 184 C447 160 563 190 800 158 V560 H0Z" fill="{BLUE}" stroke="none"/>
  <path d="M0 238 C108 212 204 227 306 208 C435 183 571 211 800 178" stroke="{PAPER}" stroke-width="7" fill="none"/>
  <path d="M0 432 C163 401 295 431 426 410 C572 386 693 407 800 393 V560 H0Z" fill="#3F7480" stroke="none"/>
  <g fill="none" stroke="{SAND_LIGHT}" stroke-width="6">
    <circle cx="95" cy="353" r="36"/>
    <circle cx="143" cy="378" r="25"/>
    <circle cx="172" cy="333" r="22"/>
  </g>
  <g fill="{ORANGE}" stroke="{INK}" stroke-width="4">
    <path d="M608 398 C625 344 659 321 699 339 C721 349 726 374 712 398 C693 430 645 440 608 398Z"/>
    <path d="M633 371 C644 350 665 342 686 350"/>
    <path d="M641 404 C654 386 674 382 696 390"/>
  </g>
  <g stroke="{INK}" stroke-width="4">
    <path d="M256 312 C310 274 342 277 386 312 C342 338 300 336 256 312Z" fill="{YELLOW}"/>
    <path d="M386 312 L418 294 L411 326Z" fill="{YELLOW}"/>
    <circle cx="286" cy="307" r="5" fill="{INK}" stroke="none"/>
    <path d="M451 266 C487 240 517 244 548 268 C518 287 484 286 451 266Z" fill="{ORANGE}"/>
    <path d="M548 268 L574 254 L568 281Z" fill="{ORANGE}"/>
    <circle cx="478" cy="262" r="4" fill="{INK}" stroke="none"/>
    <path d="M435 414 C476 385 513 387 551 415 C514 437 472 437 435 414Z" fill="{MINT}"/>
    <path d="M551 415 L579 402 L573 430Z" fill="{MINT}"/>
  </g>
  <g fill="{PAPER}" stroke="none" opacity=".8">
    <circle cx="226" cy="410" r="8"/>
    <circle cx="255" cy="426" r="13"/>
    <circle cx="292" cy="406" r="10"/>
  </g>
''')

write('dinosaur', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#E8D3B3" stroke="none"/>
  <path d="M0 330 C146 305 268 330 401 307 C542 283 690 307 800 284 V560 H0Z" fill="#C79A6B" stroke="none"/>
  <path d="M52 208 C146 158 248 180 319 223 C385 264 434 297 536 300" stroke="{BROWN}" stroke-width="8" fill="none" opacity=".45"/>
  <g stroke="{INK}" stroke-width="5" fill="{PAPER}">
    <path d="M224 398 C265 329 356 290 439 304 C501 314 540 352 556 400 C501 426 444 435 386 430 C329 425 272 417 224 398Z"/>
    <path d="M506 315 C543 282 595 277 634 294 C666 308 677 337 663 360 C648 383 615 390 585 377 C559 366 544 349 526 332" fill="{PAPER}"/>
    <path d="M240 407 V480 M335 421 V486 M423 425 V486 M502 407 V478"/>
    <path d="M185 390 C153 366 150 322 180 302 C207 284 235 292 247 314" />
  </g>
  <g fill="{PAPER}" stroke="{INK}" stroke-width="4">
    <ellipse cx="607" cy="317" rx="13" ry="10"/>
    <path d="M536 363 C500 379 471 397 450 427 C482 431 515 414 536 390Z"/>
  </g>
  <circle cx="620" cy="312" r="5" fill="{INK}" stroke="none"/>
  <g stroke="{INK}" stroke-width="4">
    <path d="M105 411 L147 398 L188 411 L149 425Z" fill="{SAND_LIGHT}"/>
    <path d="M120 397 C126 374 146 365 166 373 C182 380 186 396 180 411"/>
    <path d="M155 381 V407"/>
  </g>
  <path d="M643 444 C678 432 708 435 736 452" stroke="{LEAF_DARK}" stroke-width="6"/>
  <path d="M126 155 C159 123 198 112 239 126" stroke="{PAPER}" stroke-width="7" opacity=".75"/>
''')

write('early-human', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#D9C2A0" stroke="none"/>
  <path d="M0 453 C128 420 266 447 397 425 C535 402 680 420 800 438 V560 H0Z" fill="#A97A52" stroke="none"/>
  <path d="M0 190 C80 126 184 104 280 166 C331 198 329 290 285 331 C233 379 123 387 0 337Z" fill="#B9916B"/>
  <path d="M72 251 C95 198 153 171 210 191 C248 205 268 244 255 278 C235 327 155 347 97 315 C72 300 64 276 72 251Z" fill="#6C5145"/>
  <path d="M287 408 C315 349 351 307 402 282 C455 256 510 272 538 318 C557 349 555 390 533 420 C479 452 355 455 287 408Z" fill="{ORANGE}"/>
  <g fill="{YELLOW}" stroke="{INK}" stroke-width="4">
    <path d="M401 421 C417 384 440 368 465 378 C483 386 484 411 468 432 C451 454 418 446 401 421Z"/>
    <path d="M453 368 C466 342 486 332 507 344 C522 353 520 376 504 390 C488 404 467 395 453 368Z"/>
  </g>
  <g stroke="{INK}" stroke-width="4">
    <circle cx="248" cy="313" r="44" fill="#9D6A4E"/>
    <path d="M207 316 C206 277 228 252 258 253 C288 253 307 280 297 318 C284 352 227 355 207 316Z" fill="{BROWN}"/>
    <circle cx="238" cy="311" r="5" fill="{INK}" stroke="none"/>
    <circle cx="267" cy="311" r="5" fill="{INK}" stroke="none"/>
    <path d="M241 331 C252 338 264 337 272 328" stroke="{INK}" stroke-width="4"/>
    <path d="M227 370 C210 400 215 433 236 458 M279 369 C300 395 304 425 292 455" stroke="{INK}" stroke-width="16"/>
    <path d="M238 458 C221 470 235 482 252 477 M292 455 C310 468 297 480 281 476" fill="{BROWN}"/>
    <path d="M323 354 C337 334 356 320 379 314" />
  </g>
  <g stroke="{BROWN}" stroke-width="7">
    <path d="M347 440 L386 377"/>
    <path d="M384 375 L402 352"/>
  </g>
  <g fill="#77706A" stroke="{INK}" stroke-width="3">
    <path d="M555 434 L581 421 L602 437 L581 452Z"/>
    <path d="M594 450 L621 438 L643 452 L621 468Z"/>
  </g>
''')

write('ancient-ocean-life', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#C9D9CF" stroke="none"/>
  <path d="M0 208 C122 181 230 202 335 178 C464 149 576 183 800 151 V560 H0Z" fill="#6E9190" stroke="none"/>
  <path d="M0 241 C112 215 218 231 321 211 C454 185 588 215 800 184" stroke="{MINT_LIGHT}" stroke-width="8" fill="none"/>
  <path d="M0 431 C152 397 307 428 460 401 C600 376 712 399 800 392 V560 H0Z" fill="#B7A47C" stroke="none"/>
  <g fill="#8B7656" stroke="{INK}" stroke-width="4">
    <path d="M95 430 C66 382 85 324 125 304 C167 283 213 314 222 359 C231 404 208 444 174 455 C143 465 116 452 95 430Z"/>
    <path d="M504 438 C479 399 493 349 529 330 C568 309 611 334 623 373 C635 414 610 451 576 461 C549 469 521 459 504 438Z"/>
    <path d="M646 431 C629 402 641 368 668 354 C697 339 729 357 738 385 C746 414 726 442 701 449 C679 456 658 447 646 431Z"/>
  </g>
  <g stroke="{PAPER}" stroke-width="4" fill="none" opacity=".75">
    <path d="M101 380 C120 355 142 344 166 350"/>
    <path d="M110 404 C128 382 150 373 174 377"/>
    <path d="M517 373 C538 350 562 343 582 352"/>
    <path d="M527 400 C546 382 566 374 588 378"/>
  </g>
  <g fill="{YELLOW}" stroke="{INK}" stroke-width="3">
    <circle cx="330" cy="319" r="15"/>
    <circle cx="366" cy="289" r="10"/>
    <circle cx="403" cy="334" r="13"/>
    <circle cx="446" cy="303" r="8"/>
  </g>
  <g stroke="{INK}" stroke-width="3">
    <path d="M330 304 C320 290 321 285 330 275 C340 286 340 294 330 304Z" fill="{YELLOW}"/>
    <path d="M403 321 C393 309 395 302 403 292 C413 304 413 312 403 321Z" fill="{YELLOW}"/>
  </g>
  <g fill="none" stroke="{PAPER}" stroke-width="4" opacity=".55">
    <path d="M244 116 C274 96 303 99 325 119"/>
    <path d="M430 106 C461 87 489 90 511 111"/>
  </g>
''')

write('moon', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#1F3C45" stroke="none"/>
  <g stroke="{PAPER}" stroke-width="4">
    <path d="M112 134 V174 M92 154 H132"/>
    <path d="M618 101 V131 M603 116 H633"/>
    <path d="M694 260 V286 M681 273 H707"/>
    <path d="M180 300 V326 M167 313 H193"/>
  </g>
  <circle cx="457" cy="254" r="148" fill="{SAND_LIGHT}"/>
  <g fill="#C8A86D" stroke="{INK}" stroke-width="4">
    <circle cx="414" cy="203" r="28"/>
    <circle cx="510" cy="252" r="37"/>
    <circle cx="463" cy="330" r="22"/>
    <circle cx="374" cy="290" r="16"/>
  </g>
  <circle cx="156" cy="485" r="104" fill="{BLUE}" stroke="{INK}" stroke-width="4"/>
  <path d="M88 453 C120 428 178 431 217 456 C194 488 152 504 113 487 C97 478 89 468 88 453Z" fill="{LEAF}" stroke="{INK}" stroke-width="4"/>
  <path d="M196 419 C224 407 249 420 256 444 C238 463 214 464 198 449Z" fill="{MINT}" stroke="{INK}" stroke-width="4"/>
  <path d="M264 335 C300 314 335 328 344 357" stroke="{PAPER}" stroke-width="7" fill="none"/>
''')

write('sun', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#F1D5A6" stroke="none"/>
  <circle cx="400" cy="244" r="104" fill="{YELLOW}"/>
  <g stroke="{ORANGE}" stroke-width="8">
    <path d="M400 91 V48"/>
    <path d="M400 397 V440"/>
    <path d="M247 244 H204"/>
    <path d="M553 244 H596"/>
    <path d="M292 136 L261 105"/>
    <path d="M508 136 L539 105"/>
    <path d="M292 352 L261 383"/>
    <path d="M508 352 L539 383"/>
  </g>
  <path d="M0 434 C120 402 224 424 334 404 C466 379 587 407 800 380 V560 H0Z" fill="{LEAF}" stroke="none"/>
  <g fill="{PAPER}" stroke="{INK}" stroke-width="4">
    <path d="M94 205 C113 170 150 157 177 174 C203 191 211 222 198 245 C179 278 123 281 96 248 C84 234 82 218 94 205Z"/>
    <path d="M612 164 C627 137 657 126 678 140 C699 153 705 178 695 196 C681 221 640 224 618 199 C609 188 606 176 612 164Z"/>
  </g>
  <g stroke="{INK}" stroke-width="4" fill="none">
    <path d="M126 239 C148 224 170 224 192 239"/>
    <path d="M640 194 C657 183 674 184 690 194"/>
  </g>
  <path d="M55 466 C140 450 218 469 295 454 C377 438 445 450 515 468 C603 490 698 470 765 454" stroke="{MINT}" stroke-width="8"/>
''')

write('solar-system', f'''
  <rect x="0" y="0" width="800" height="560" rx="18" fill="#203A42" stroke="none"/>
  <circle cx="166" cy="280" r="74" fill="{YELLOW}"/>
  <g fill="none" stroke="{PAPER}" stroke-width="3" opacity=".55">
    <ellipse cx="166" cy="280" rx="144" ry="90"/>
    <ellipse cx="166" cy="280" rx="226" ry="144"/>
    <ellipse cx="166" cy="280" rx="318" ry="198"/>
    <ellipse cx="166" cy="280" rx="424" ry="254"/>
  </g>
  <g stroke="{INK}" stroke-width="4">
    <circle cx="302" cy="280" r="17" fill="{SAND}"/>
    <circle cx="388" cy="280" r="22" fill="{ORANGE}"/>
    <circle cx="388" cy="280" r="5" fill="{INK}" stroke="none"/>
    <circle cx="484" cy="280" r="27" fill="{BLUE}"/>
    <path d="M475 259 C489 265 496 277 491 291" fill="{LEAF}" stroke="none"/>
    <circle cx="488" cy="286" r="5" fill="{INK}" stroke="none"/>
    <circle cx="592" cy="280" r="20" fill="{BRICK}"/>
    <circle cx="690" cy="280" r="16" fill="{SAND_LIGHT}"/>
  </g>
  <g fill="{PAPER}" stroke="none">
    <circle cx="620" cy="92" r="4"/>
    <circle cx="707" cy="154" r="5"/>
    <circle cx="552" cy="64" r="3"/>
    <circle cx="726" cy="415" r="4"/>
  </g>
''')

icon = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="{TEAL}"/>
  <circle cx="256" cy="256" r="154" fill="{MINT_LIGHT}" stroke="{PAPER}" stroke-width="14"/>
  <path d="M155 196 C181 159 229 147 270 168 C295 181 303 203 291 221 C277 242 242 240 216 232 C192 225 170 210 155 196Z" fill="{LEAF}" stroke="{INK}" stroke-width="8"/>
  <path d="M287 284 C325 269 358 282 369 311 C380 340 363 372 333 383 C306 393 278 380 267 357 C257 336 265 300 287 284Z" fill="{LEAF}" stroke="{INK}" stroke-width="8"/>
  <path d="M174 353 C197 334 224 335 244 351" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>
  <circle cx="338" cy="194" r="20" fill="{YELLOW}" stroke="{INK}" stroke-width="8"/>
</svg>
'''
(Path('public/icons/icon.svg')).write_text(icon, encoding='utf-8')
print('generated', len(list(OUT.glob('*.svg'))), 'artwork files')
