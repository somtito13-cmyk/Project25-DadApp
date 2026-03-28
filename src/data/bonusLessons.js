// Dad App — Bonus Lessons
// Additional lessons for each skill tree

export const BONUS_LESSONS = [
  {
    treeId: 'financial',
    lessons: [
      {
        id: 'fin-7',
        title: 'Investing Basics',
        subtitle: 'Make your money work while you sleep',
        duration: '5 min',
        xp: 100,
        content: {
          intro: "Investing isn't gambling and it isn't just for rich people. The earlier you start, the less you need to put in. Time is your biggest advantage right now.",
          steps: [
            { title: 'Index funds are your best friend', detail: "An index fund owns a tiny piece of hundreds of companies at once. You don't pick stocks — you buy the whole market. The S&P 500 has averaged ~10% per year over the last 100 years. One fund. Done." },
            { title: 'Compound interest is magic', detail: "If you invest $200/month starting at 20, you'll have over $600,000 by 60 at a 10% average return. Wait until 30 to start? You'll have about $225,000. Same monthly amount — ten years less time costs you $375,000." },
            { title: 'Where to start', detail: "Open a Roth IRA at Fidelity, Schwab, or Vanguard. It's free. Buy a target-date fund or a total market index fund (like VTI or FXAIX). Set up automatic monthly contributions — even $25 counts." },
            { title: 'What NOT to do', detail: "Don't day-trade. Don't buy crypto because your friend made money. Don't try to time the market. Don't touch the money until retirement. Boring investing beats exciting investing 99% of the time." },
          ],
          tip: "If your employer offers a 401(k) match, contribute at least enough to get the full match. That's free money — literally a 100% return on day one.",
          challenge: 'Google "compound interest calculator" and plug in $100/month at 10% for 40 years. Look at how much of that total is interest you never had to earn.',
        },
      },
      {
        id: 'fin-8',
        title: 'Car Insurance Explained',
        subtitle: 'What you\'re actually paying for',
        duration: '5 min',
        xp: 75,
        content: {
          intro: "Car insurance is required by law in almost every state, but nobody explains what you're buying. Here's the breakdown so you don't overpay or underinsure.",
          steps: [
            { title: 'Liability', detail: "This is the minimum you need by law. It pays for the OTHER person's car and medical bills if you cause an accident. It does NOT cover your car. Typical minimum is 25/50/25 — $25k per person injury, $50k total injury, $25k property damage." },
            { title: 'Collision & Comprehensive', detail: "Collision covers YOUR car in a crash. Comprehensive covers theft, hail, deer, falling trees — basically anything that isn't a crash. If your car is worth less than $5,000, these might not be worth paying for." },
            { title: 'Deductibles', detail: "The amount you pay before insurance kicks in. A $500 deductible means you pay the first $500 of any claim. Higher deductible = lower monthly payment. If you have savings, a $1,000 deductible saves you real money each month." },
            { title: 'How to shop', detail: "Get quotes from at least 3 companies. GEICO, Progressive, State Farm — just go to their websites. Same coverage, wildly different prices. Ask about discounts: good student, low mileage, bundling with renter's insurance." },
          ],
          tip: "Don't just go with whoever your parents use. Your rate is based on YOUR driving record, age, and car. Shop around every year — loyalty doesn't get you discounts, switching does.",
          challenge: "If you have car insurance, pull up your policy and identify your liability limits, deductible, and whether you have collision/comprehensive. If you don't have a car yet, get a quote online to see what it would cost.",
        },
      },
      {
        id: 'fin-9',
        title: 'Renting vs Buying',
        subtitle: 'The real math behind the biggest debate',
        duration: '5 min',
        xp: 100,
        content: {
          intro: "Everyone says 'renting is throwing money away.' That's not always true. Both renting and buying cost money — the question is which costs make sense for your situation.",
          steps: [
            { title: 'When renting wins', detail: "You're not sure where you'll be in 2-3 years. You don't have a 3-6 month emergency fund PLUS a down payment. The housing market in your area is overpriced. You value flexibility over equity. There's zero shame in renting — it's a financial tool, not a failure." },
            { title: 'When buying wins', detail: "You plan to stay 5+ years. You have 3-20% down payment saved (not borrowed). Your total housing cost (mortgage + taxes + insurance + maintenance) is close to what you'd pay in rent. You want to build equity instead of paying someone else's mortgage." },
            { title: 'Hidden costs of buying', detail: "Property taxes ($2,000-10,000+/year). Homeowner's insurance ($1,000-3,000/year). Maintenance (budget 1-2% of home value per year). HOA fees ($200-500/month in some places). Closing costs (2-5% of purchase price). That water heater that dies at 2 AM? That's on you now." },
            { title: 'Hidden costs of renting', detail: "Rent increases (typically 3-8% per year). No equity being built. Less control over your space. Moving costs every time your lease ends or rent jumps. Application fees that add up." },
          ],
          tip: "Use the New York Times 'Is It Better to Rent or Buy?' calculator. Plug in your real numbers. The math doesn't lie, and the answer is different for everyone.",
          challenge: 'Look up the median home price in your area. Calculate what a 5% down payment would be, then estimate the monthly mortgage payment using an online calculator. Compare it to local rent prices.',
        },
      },
    ],
  },
  {
    treeId: 'fixit',
    lessons: [
      {
        id: 'fix-7',
        title: 'Painting a Room',
        subtitle: 'The weekend project that transforms a space',
        duration: '5 min',
        xp: 100,
        content: {
          intro: "A fresh coat of paint is the cheapest way to completely change a room. But a bad paint job looks worse than no paint at all. The secret? 80% of the work is prep.",
          steps: [
            { title: 'Prep the room', detail: "Move furniture to the center and cover it with drop cloths or old sheets. Remove outlet covers and light switch plates (put screws in a bag so you don't lose them). Fill any nail holes with spackle, let it dry, sand smooth. Wipe walls with a damp cloth to remove dust." },
            { title: 'Tape like you mean it', detail: "Use blue painter's tape (not masking tape) along trim, ceiling edges, and anywhere you don't want paint. Press the edge down firmly with your fingernail or a putty knife. Seal that edge. Bleed-through happens when the tape isn't pressed tight." },
            { title: 'Cut in first', detail: "Use a 2-inch angled brush to paint a 2-3 inch border along all edges — ceiling line, corners, around trim, around outlets. This is called 'cutting in.' Do one wall at a time, then immediately roll that wall while the cut-in is still wet." },
            { title: 'Roll like a pro', detail: "Load the roller, roll off excess on the tray. Start with a W or M pattern on the wall to spread paint, then roll evenly up and down to smooth it out. Don't press hard — let the roller do the work. Two thin coats beat one thick coat every time. Wait 2-4 hours between coats." },
          ],
          tip: "Buy better paint, not more paint. One gallon of $40 paint covers better in fewer coats than two gallons of $20 paint. Benjamin Moore and Sherwin-Williams are worth the price. And buy a good roller — cheap ones leave fuzz on your walls.",
          challenge: 'Pick one small space — a bathroom or closet — and paint it this weekend. Start small so your first project is manageable.',
        },
      },
      {
        id: 'fix-8',
        title: 'Basic Electrical Safety',
        subtitle: 'Don\'t be the cautionary tale',
        duration: '4 min',
        xp: 75,
        content: {
          intro: "Electricity can kill you. That's not dramatic — it's a fact. But understanding your home's electrical system keeps you safe and saves you money on simple fixes.",
          steps: [
            { title: 'Find your breaker box', detail: "Usually in a garage, basement, or utility closet. Open it and you'll see rows of switches (breakers). Each one controls a different circuit in your house — kitchen, bathroom, bedrooms, etc. Label them if they aren't already." },
            { title: 'Tripped breaker', detail: "If an outlet or room stops working, check the breaker box. A tripped breaker will be in the middle position or off. Flip it fully OFF, then back ON. If it trips again immediately, you have a real problem — call an electrician." },
            { title: 'What you CAN do yourself', detail: "Replace a light switch or outlet (breaker OFF first, confirm with a voltage tester — $15 at Home Depot). Change light fixtures. Reset a tripped GFCI outlet (the one with the little buttons in bathrooms and kitchens — just press the reset button)." },
            { title: 'What you should NEVER do', detail: "Anything inside the breaker panel itself. Adding new circuits. Wiring that involves your main service line. Working on anything while the power is still on. If you're unsure, stop. An electrician costs $100-200 for a service call. A house fire or electrocution costs everything." },
          ],
          tip: "Buy a non-contact voltage tester ($15-20). You hold it near a wire and it beeps if there's electricity flowing. Always test before touching any wiring, even if you think you flipped the right breaker.",
          challenge: 'Find your breaker box right now. Open it and read the labels. Can you identify which breaker controls your bedroom? Your kitchen?',
        },
      },
      {
        id: 'fix-9',
        title: 'Buying a Used Car',
        subtitle: 'Don\'t get taken for a ride',
        duration: '5 min',
        xp: 100,
        content: {
          intro: "A used car is probably the biggest purchase you'll make before a house. The wrong one drains your bank account for years. The right one runs for 100,000 miles without drama.",
          steps: [
            { title: 'Research before you look', detail: "Decide on 2-3 reliable models (Toyota Camry, Honda Civic, Mazda3 — boring cars are cheap to maintain). Set your budget. Check KBB.com and Edmunds for fair prices. A car that's 3-5 years old with 30,000-60,000 miles is the sweet spot — someone else ate the depreciation." },
            { title: 'Red flags to walk away from', detail: "Salvage title (was totaled and rebuilt). More than 2 owners. Rust under the car or in the wheel wells. Check engine light on during test drive. Seller won't let you get an inspection. Price way below market value. 'I need to sell it today' pressure." },
            { title: 'The inspection', detail: "ALWAYS get a pre-purchase inspection from YOUR mechanic (not theirs). Costs $100-150 and saves you thousands. They'll check the engine, transmission, brakes, suspension, and find hidden problems. No inspection = no deal." },
            { title: 'Negotiation', detail: "The listed price is never the real price. Start 10-15% below asking. Point to specific things — 'tires need replacing soon, that's $400' or 'KBB says fair price is $X.' Be willing to walk away. There's always another car. Never mention your monthly payment budget — they'll stretch the loan to make any price 'fit.'" },
          ],
          tip: "Run the VIN (Vehicle Identification Number) through a free Carfax summary or NICB.org to check for accidents, floods, and theft history. The VIN is on the dashboard by the windshield or inside the driver's door frame.",
          challenge: 'Pick a car you might want someday. Look it up on KBB.com and find the fair purchase price for a 3-year-old model with 40,000 miles in your area.',
        },
      },
    ],
  },
  {
    treeId: 'adulting',
    lessons: [
      {
        id: 'adult-7',
        title: 'Cooking 5 Basic Meals',
        subtitle: 'Feed yourself without delivery apps',
        duration: '5 min',
        xp: 100,
        content: {
          intro: "You don't need to be a chef. You need five solid meals you can make reliably, cheaply, and without thinking too hard. Master these and you'll eat better than 90% of people your age.",
          steps: [
            { title: 'Scrambled eggs', detail: "Crack 3 eggs in a bowl, add a splash of milk, whisk with a fork. Medium-low heat, butter in the pan. Pour in eggs, stir slowly with a spatula. Pull them off the heat BEFORE they look done — they keep cooking. Salt and pepper. Total cost: about $0.75. Total time: 5 minutes." },
            { title: 'Pasta with meat sauce', detail: "Brown 1 lb ground beef in a pan, drain the grease. Add a jar of marinara sauce, simmer 10 minutes. Boil pasta according to the box. Combine. Feeds you for 3-4 meals. Total cost: about $8. Total time: 20 minutes." },
            { title: 'Rice and chicken', detail: "Season chicken thighs with salt, pepper, garlic powder, paprika. Bake at 400°F for 25-30 minutes until internal temp hits 165°F (get a $10 meat thermometer). Make rice in a pot: 1 cup rice, 2 cups water, bring to boil, reduce to low, cover, 18 minutes. Don't lift the lid." },
            { title: 'Stir fry', detail: "Cut up any vegetables you have (bell peppers, broccoli, onion, carrots). Slice chicken or beef thin. High heat, oil in a pan. Cook meat first, remove. Cook veggies 3-4 minutes (still a little crunchy is good). Add meat back. Soy sauce + garlic + a pinch of sugar. Serve over rice." },
            { title: 'Chili', detail: "Brown 1 lb ground beef. Add 2 cans of diced tomatoes, 2 cans of beans (drained), chili powder, cumin, garlic powder, salt. Simmer 30 minutes. That's it. Makes 6+ servings. Freezes well. Costs about $10 total. Put it on rice, eat it with chips, or just eat it with a spoon." },
          ],
          tip: "Buy these staples and always have them: salt, pepper, garlic powder, olive oil, butter, soy sauce, pasta, rice, canned tomatoes, and eggs. With just these, you can always eat.",
          challenge: 'Pick one of these five meals and cook it tonight. Not tomorrow — tonight. You learn by doing, not by reading.',
        },
      },
      {
        id: 'adult-8',
        title: 'Navigating the DMV',
        subtitle: 'Survive the most hated errand in America',
        duration: '4 min',
        xp: 75,
        content: {
          intro: "The DMV doesn't have to be a nightmare. Most of the horror stories come from people who showed up unprepared. Don't be that person.",
          steps: [
            { title: 'Make an appointment', detail: "Most states let you book appointments online at your state's DMV website. An appointment turns a 3-hour wait into a 20-minute visit. Walk-ins are for people who enjoy suffering." },
            { title: 'What to bring', detail: "This varies by state and task, but generally: government-issued ID or birth certificate, Social Security card, proof of address (utility bill, bank statement), proof of insurance if registering a car, and a check or card for fees. Check your state's DMV website for the EXACT list. Missing one document = wasted trip." },
            { title: 'Common tasks', detail: "Getting a license: bring your permit, pass the road test, bring a registered/insured car to test in. Registering a car: bring the title (seller signs it over to you), bill of sale, insurance card, and payment for registration fees. Renewing a license: many states let you do this ONLINE — check first." },
            { title: 'Tips for the visit', detail: "Go Tuesday-Thursday, mid-morning. Mondays and Fridays are packed. Bring all your documents in a folder. Have your forms filled out before you get to the counter (download them from the website). Be polite to the staff — they deal with angry people all day. Kindness goes a long way." },
          ],
          tip: "Take a photo of every document you bring and email it to yourself before you go. If something gets lost, you have a backup. Also, some DMV tasks can be done at AAA offices with way shorter lines — worth checking.",
          challenge: 'Go to your state\'s DMV website right now and find out what documents you\'d need to get or renew your license. Bookmark the page.',
        },
      },
      {
        id: 'adult-9',
        title: 'Setting Up Your First Budget App',
        subtitle: 'Track your money in 15 minutes',
        duration: '4 min',
        xp: 75,
        content: {
          intro: "Knowing the 50/30/20 rule is great. Actually tracking where your money goes is what changes your life. A budget app makes it automatic so you don't have to think about it.",
          steps: [
            { title: 'Pick your app', detail: "Free options: Mint (now Credit Karma), YNAB (free trial then $14/month but worth it), EveryDollar (Dave Ramsey's app, free basic version), or just a Google Sheet. Start with a free one. You can always switch later." },
            { title: 'Connect your accounts', detail: "Link your checking account, savings account, and any credit cards. The app will automatically import and categorize your transactions. This takes about 10 minutes the first time. Use your bank's official login — these apps use the same security as your bank." },
            { title: 'Set your categories', detail: "Keep it simple: Rent, Food (groceries AND eating out — separate them), Transportation, Phone, Subscriptions, Fun Money, Savings. Don't create 30 categories. You won't maintain it. Five to eight categories is plenty." },
            { title: 'The weekly check-in', detail: "Every Sunday, spend 5 minutes reviewing the past week. Did you eat out more than you planned? Did a subscription you forgot about get charged? The power isn't in the app — it's in the habit of looking at your numbers regularly." },
          ],
          tip: "The first month is just observation. Don't try to change everything at once. Track for 30 days, see where your money actually goes, then set realistic targets for month two. You'll be shocked at how much those small purchases add up.",
          challenge: 'Download one budget app right now — before you close this lesson. Connect at least one account. That\'s it. Just get it set up. You can organize categories later.',
        },
      },
    ],
  },
];
