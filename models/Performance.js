const mongoose = require('mongoose');

const performanceSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    playerName: String,
    date: {
        type: Date,
        default: Date.now
    },
    batting: {
        runsScored: { type: Number, default: 0 },
        ballsFaced: { type: Number, default: 0 },
        strikeRate: { type: Number, default: 0 },
        fours: { type: Number, default: 0 },
        sixes: { type: Number, default: 0 }
    },
    bowling: {
        wickets: { type: Number, default: 0 },
        overs: { type: Number, default: 0 },
        runsConceded: { type: Number, default: 0 },
        economy: { type: Number, default: 0 },
        maidenOvers: { type: Number, default: 0 }
    },
    fielding: {
        catches: { type: Number, default: 0 },
        stumpings: { type: Number, default: 0 },
        runOuts: { type: Number, default: 0 }
    },
    statValue: {
        type: Number,
        default: 0
    },
    category: {
        type: String,
        enum: ['Batting', 'Bowling', 'Fielding'],
        default: 'Batting'
    },
    notes: String,
    coachFeedback: String,
    matchType: {
        type: String,
        enum: ['Practice', 'T20', 'ODI', 'Test', 'T10'],
        default: 'Practice'
    }
});

module.exports = mongoose.model('Performance', performanceSchema);
