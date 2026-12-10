const { expect } = require('chai');
const { Athlete } = require('../../src/domain/entities/athlete');

describe('Athlete Entity', () => {
  it('should create an athlete', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC' });
    expect(athlete.name).to.equal('John');
    expect(athlete.status).to.equal('Active');
  });

  it('should calculate age', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC' });
    expect(athlete.age.value).to.be.at.least(15);
  });

  it('should be eligible if age 10-18', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC' });
    expect(athlete.isEligible()).to.be.true;
    expect(athlete.getEligibility()).to.equal('Eligible');
  });

  it('should be ineligible if age < 10', () => {
    const athlete = new Athlete({ name: 'Toddler', dob: '2022-01-01', sport: 'Football', did: 'did:ethr:0xABC' });
    expect(athlete.isEligible()).to.be.false;
    expect(athlete.getEligibility()).to.equal('Ineligible');
  });

  it('should be revoked if status is Revoked', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC', status: 'Revoked' });
    expect(athlete.isRevoked()).to.be.true;
    expect(athlete.getEligibility()).to.equal('Revoked');
  });

  it('should revoke and set reason', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC' });
    athlete.revoke('Age fraud');
    expect(athlete.isRevoked()).to.be.true;
    expect(athlete.revocationReason).to.equal('Age fraud');
  });

  it('should produce JSON output', () => {
    const athlete = new Athlete({ name: 'John', dob: '2010-01-01', sport: 'Football', did: 'did:ethr:0xABC', school_id: 1 });
    const json = athlete.toJSON();
    expect(json).to.have.all.keys('id', 'name', 'dob', 'gender', 'school_id', 'sport', 'did', 'ipfs_hash', 'selfie_ipfs_hash', 'status', 'nft_token_id', 'nft_metadata_uri', 'registered_at', 'team_id');
    expect(json.name).to.equal('John');
  });

  it('should create from DB row', () => {
    const row = { name: 'Jane', dob: new Date('2010-06-15'), sport: 'Netball', did: 'did:ethr:0xDEF', school_id: 2 };
    const athlete = Athlete.fromDB(row);
    expect(athlete.name).to.equal('Jane');
    expect(athlete.schoolId).to.equal(2);
  });
});
