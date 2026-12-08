import { expect } from 'chai';
import { mount, shallow } from 'enzyme';

import Dotter from '../dotter';
import { clampToWindowCenter } from '../../common/helpers';
import { SCORING_MATRIX_NAMES, MATCH, MISMATCH } from '../../constants/constants';
import { SCORING_MATRICES } from '../../constants/scoring_matrices/scoring_matrices';



describe('DotterPanel test suite', () => {
    let s1 = "AAAAAAATTTCCCCCCTTGC";  // len 20
    let s2 = "AAAGAAATTTCCCCCCATGC";

    it('dotter.calculateMatches', () => {
        let d2 = new Dotter(600, 1, s1,s2, SCORING_MATRIX_NAMES.IDENTITY);
        let score = d2.calculateMatches(s1, s2);
        expect(score).to.be.equal(18);
    });

    it('dotter.calculateScore, sequence of 1 char', () => {
        let s1 = "G", s2 = "V";
        let d = new Dotter(600, 1, s1,s2, SCORING_MATRIX_NAMES.BLOSUM80);
        let score = d.calculateScore(s1, s2);
        expect(score).to.be.equal(-4);
    });
    it('dotter.calculateScore, more', () => {
        let s1 = "ARN", s2 = "NRA";
        let d = new Dotter(600, 1, s1,s2, SCORING_MATRIX_NAMES.BLOSUM80);
        let score = d.calculateScore(s1, s2);
        expect(score).to.be.equal(-2 + 6 + -2);
    });

    it('dotter.seqIndexFromCoordinate(px)', () => {
        let d = new Dotter(600, 1, s1,s2, SCORING_MATRIX_NAMES.BLOSUM80);
        expect(d.seqIndexFromCoordinate(300)).to.be.equal(10);
        expect(d.seqIndexFromCoordinate(150)).to.be.equal(5);
        expect(d.seqIndexFromCoordinate(100)).to.be.equal(3);
        expect(d.seqIndexFromCoordinate(60)).to.be.equal(2);
        expect(d.seqIndexFromCoordinate(13)).to.be.equal(0);

        expect(d.seqIndexFromCoordinate(0)).to.be.equal(0);
        expect(d.seqIndexFromCoordinate(1)).to.be.equal(0);
        expect(d.seqIndexFromCoordinate(2)).to.be.equal(0);
        expect(d.seqIndexFromCoordinate(598)).to.be.equal(19);
        expect(d.seqIndexFromCoordinate(599)).to.be.equal(19);
        //expect(d.seqIndexFromCoordinate(600, 300, 600)).to.be.equal(20); // but 600 is out of scale! 0-599
    });

    it('dotter.coordinateFromSeqIndex(index)', () => {
        let d = new Dotter(600, 1, s1,s2, SCORING_MATRIX_NAMES.BLOSUM80);
        expect(d.coordinateFromSeqIndex(1)).to.be.equal(30);
        expect(d.coordinateFromSeqIndex(3)).to.be.equal(90);
        expect(d.coordinateFromSeqIndex(4)).to.be.equal(120);
        expect(d.coordinateFromSeqIndex(10)).to.be.equal(300);
    });

    /* Brute-force score of the two windows starting at (di, dj), for the identity matrix */
    function bruteForceScore(s1, s2, di, dj, ws) {
        let score = 0;
        for (let k=0; k < ws; k++) {
            if (s1[dj+k] === s2[di+k]) score++;
        }
        return score;
    }

    function checkAllDots(s1, s2, ws, canvasSize) {
        let d = new Dotter(canvasSize, ws, s1, s2, SCORING_MATRIX_NAMES.IDENTITY);
        d.calculateScores();
        let nw1 = s1.length - ws + 1, nw2 = s2.length - ws + 1;
        let min = Infinity, max = -Infinity;
        for (let di=0; di < nw2; di++) {
            for (let dj=0; dj < nw1; dj++) {
                let expected = bruteForceScore(s1, s2, di, dj, ws);
                min = Math.min(min, expected); max = Math.max(max, expected);
                let px = d.coordinateFromSeqIndex(di) * canvasSize + d.coordinateFromSeqIndex(dj);
                expect(d.scores[px], `ws=${ws} at (${di},${dj})`).to.be.equal(expected);
                // The info panel reports the score of the windows centered on the inspected chars
                expect(d.scoreAround(d.centerFromWindowStart(di), d.centerFromWindowStart(dj))).to.be.equal(expected);
            }
        }
        expect(d.minScore).to.be.equal(min);
        expect(d.maxScore).to.be.equal(max);
        expect(d.maxScore).to.be.at.most(ws);
        return d;
    }

    it('dotter.calculateScores matches brute force for all window sizes (issue #32)', () => {
        for (let ws=1; ws <= 5; ws++) {
            checkAllDots("VDKETVV", "TVVKV", ws, 100);
            checkAllDots("TVVKV", "VDKETVV", ws, 100);
            checkAllDots(s1, s2, ws, 600);
        }
    });

    it('dotter, window size 2 on the sequences of issue #32', () => {
        let d = checkAllDots("VDKETVV", "TVVKV", 2, 100);
        expect(d.maxScore).to.be.equal(2);
        // "ET" vs "TV": 0, "TV" vs "VV": 1, "TV" vs "VK": 0
        expect(d.windowScore(0, 3)).to.be.equal(0);
        expect(d.windowScore(1, 4)).to.be.equal(1);
        expect(d.windowScore(2, 4)).to.be.equal(0);
    });

    it('dotter, crosshair stays on the dots', () => {
        let ws = 2, canvasSize = 100;
        let a = "VDKETVV";
        let d = new Dotter(canvasSize, ws, a, "TVVKV", SCORING_MATRIX_NAMES.IDENTITY);
        let last = clampToWindowCenter(a.length - 1, a.length, ws);
        expect(last).to.be.equal(a.length - 2);
        expect(d.coordinateFromCenterIndex(last)).to.be.below(canvasSize);
        expect(d.coordinateFromCenterIndex(clampToWindowCenter(0, a.length, ws))).to.be.equal(0);
        // Window 3 is centered: chars 0 and len-1 have no complete window
        expect(clampToWindowCenter(0, 7, 3)).to.be.equal(1);
        expect(clampToWindowCenter(6, 7, 3)).to.be.equal(5);
        // Window 4 has one more char on the right, like the box in the two-sequences panel
        expect(clampToWindowCenter(0, 7, 4)).to.be.equal(1);
        expect(clampToWindowCenter(6, 7, 4)).to.be.equal(4);
        // Sequence shorter than the window: stay inside the sequence
        expect(clampToWindowCenter(5, 3, 4)).to.be.equal(2);
    });

});
