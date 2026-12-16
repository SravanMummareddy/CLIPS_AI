"""The Gimli Glider, 2-minute demo. One row per spoken line, in order.
(id, speaker, gap in seconds before the line, emotion 0.3 calm .. 1.0 wild, text)"""
LINES = [
 # 1 hook
 ("hook1", "narr", 0.7, .60, "Forty-one thousand feet. Sixty-nine people on board."),
 ("hook2", "narr", 0.35, .75, "And this almost brand new jet... is about to run out of fuel!"),
 ("hook3", "cap",  1.1, .55, "Uh... what was that?"),
 ("hook4", "cop",  0.15, .80, "Fuel pressure! Left side!"),
 ("hook5", "narr", 0.45, .80, "And here's the crazy part. They had checked the fuel. Twice!"),
 # 2 route (title card sits in the gap)
 ("map1", "narr", 3.0, .55, "July, nineteen eighty-three. Air Canada Flight 143 is flying from Montreal, to Ottawa, to Edmonton."),
 ("map2", "narr", 0.35, .70, "There's just one small problem. The fuel gauges are dead."),
 # 3 fuel check
 ("stick1", "narr", 0.5, .65, "So the crew measures the fuel with a stick. Yes... a stick! Then they do the math by hand."),
 ("stick2", "crew", 0.4, .75, "Twenty-two thousand, three hundred! You're good to go!"),
 ("stick3", "cop",  0.3, .55, "Great! Kilos?"),
 ("stick4", "crew", 0.75, .60, "Uh... sure!"),
 # 4 the mistake
 ("math1", "narr", 0.5, .75, "Nope. Pounds!"),
 ("math2", "narr", 0.35, .60, "This new jet counted fuel in kilograms. The rest of the fleet still used pounds."),
 ("math3", "narr", 0.3, .65, "And a pound is less than half a kilogram. So they took off... with less than half the fuel they needed!"),
 # 5 engines out
 ("out1", "narr", 0.9, .60, "Halfway to Edmonton, the left engine stops."),
 ("out2", "narr", 0.7, .50, "Then... the right."),
 ("out3", "cop",  2.0, .80, "What does that sound mean?!"),
 ("out4", "cap",  0.3, .45, "I don't know. I've never heard it before."),
 ("out5", "narr", 0.6, .55, "Both engines, gone. Most of the screens, black. A giant passenger jet... is now a glider."),
 ("out6", "cop",  0.5, .95, "Checklist! Both engines out, both engines out... There's no page for that!"),
 # 6 luck
 ("luck1", "narr", 0.5, .70, "But they have one incredible piece of luck. The captain flies gliders... for fun!"),
 ("luck2", "cap",  0.35, .50, "This one is... a little bigger."),
 # 7 Gimli
 ("gim1", "narr", 0.6, .60, "They can't make it to Winnipeg. But the co-pilot remembers an old air force base, in a town called Gimli."),
 ("gim2", "cop",  0.3, .75, "I trained there! Long runway. Totally empty!"),
 ("gim3", "narr", 0.7, .65, "It was not empty."),
 # 8 race day
 ("race1", "narr", 1.2, .75, "The old runway is now a race track. And today... is race day!"),
 ("race2", "kid",  0.8, .60, "Hey... is that a plane?"),
 ("race3", "kid2", 0.5, .95, "Pedal! Pedal! Pedal!"),
 # 9 the slip
 ("slip1", "narr", 0.5, .70, "They're too high! So the captain tries an old glider trick. He flies the jet... sideways!"),
 ("slip2", "cop",  0.3, .95, "Are we going sideways?!"),
 ("slip3", "cap",  0.25, .40, "Yep."),
 # 10 landing
 ("land1", "narr", 0.8, .80, "Wheels down! Two tires blow! The nose hits the ground!"),
 ("land2", "narr", 2.4, .50, "And then... it stops."),
 ("land3", "narr", 0.8, .80, "All sixty-nine people... survived!"),
 # 11 button
 ("end1", "narr", 0.9, .60, "They fixed the plane, and it flew for about twenty-five more years."),
 ("end2", "narr", 0.4, .60, "All because of one tiny question."),
 ("end3", "cop",  0.6, .60, "So... kilos? Or pounds?"),
]
TAIL = 3.2   # seconds after the last line
