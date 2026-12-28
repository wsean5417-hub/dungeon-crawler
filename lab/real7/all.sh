cd $(dirname $0); W=${W:-640}; H=$((W*9/16)); P=${P:-10}; O=${O:-low}; mkdir -p $O
go() { n=$1; shift; nice -n 10 env/bin/python draw.py $n $O/$n.png --w $W --h $H --spp $P "$@" > $O/$n.log 2>&1; python3 glow.py $O/$n.png $O/$n.jpg .5; echo done $n; }
for n in ${N:-close castle neon ship}; do case $n in
close) go close --cam 3.2,1.7,8.2,5.7,.65,4.2,30 --lamp 2 --fill 3 --strip 0 --top 2.6 --expo .35;;
castle) go castle --cam 4.6,2.3,9.4,8.0,.55,3.2,34 --lamp 2 --fill 1.2 --stone --floor .17,.155,.135,.78,0 --top 1.1 --topcol .62,.74,1 --expo .5;;
neon) go neon --cam 3.0,1.7,10.2,6.5,1.0,3.4,34 --lamp 1.8 --fill 1.6 --floor .05,.05,.065,.16,0 --top .8 --topcol .55,.5,1 --expo .5;;
ship) go ship --cam 0.9,2.6,5.6,-1.9,.75,-1.2,40 --lamp 1.6 --fill 2.2 --floor none --plain 4 --expo .6;;
station) go station --lamp 2 --fill 2.6 --strip 0 --top 3.4 --expo .9;;
trooper) go trooper --cam 5.6,1.25,6.2,7.4,.98,4.5,26 --fstop 1.4 --lamp 2 --fill 3 --strip 0 --top 2.6 --expo .4;;
player) go player --cam 6.3,1.25,6.3,4.6,.98,4.5,26 --fstop 1.4 --lamp 2 --fill 3 --strip 0 --top 2.6 --expo .4;;
brute) go brute --cam 1.0,1.5,8.2,2.9,.72,3.0,30 --fstop 1.6 --wet .3 --lamp 2 --fill 2.6 --strip 0 --top 2.6 --expo .5;;
esac; done; echo ALLDONE
