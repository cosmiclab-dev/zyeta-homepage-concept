"""Words for version 4. Facts come from ../../build/content.py and ../../v3/build/content3.py."""
STOPS = [
    dict(id='home', place='Bengaluru, 8:40 in the morning', time='8:40'),
    dict(id='linkedin', f='linkedin', place='LinkedIn, Bengaluru', time='9:15'),
    dict(id='slide', f='seven1', place='7-Eleven, the first', time='11:30'),
    dict(id='mustang', f='seven2', place='7-Eleven, the second', time='14:00'),
    dict(id='highway', place='On the highway', time='17:45', h='The long way to Hyderabad', p='Two cities, five offices, and nothing copied from one stop to the next.'),
    dict(id='iff', f='iff', place='IFF, Hyderabad', time='18:30'),
    dict(id='tdcx', f='tdcx', place='TDCX, Hyderabad', time='20:00'),
    dict(id='plot', place='Your plot', time='21:02', h='This one is yours', p='An empty plot, one lamp and no plan yet. Tell us who is coming in, and we will work out what would make the trip worth it.'),
]
LINES = {  # one plain sentence at the kerb; the project page says more
    'linkedin': 'Reception sits under a canopy of printed textile, with cane screens and arched booths behind it.',
    'seven1': 'Swings, a seesaw and a red spiral slide, planted in the middle of the floor.',
    'seven2': 'The client came back for a second floor. This one is drawn from car culture, up to an all-red boardroom.',
    'iff': 'They make flavours and fragrances, so the floor changes mood as you cross it.',
    'tdcx': 'Local faces on brick, floral pattern on glass and mustard booths behind the plants.',
}
