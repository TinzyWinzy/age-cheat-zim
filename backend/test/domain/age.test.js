const { expect } = require('chai');
const { Age } = require('../../src/domain/value-objects/age');

describe('Age Value Object', () => {
  it('should calculate age correctly', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 15);
    const age = Age.fromDateOfBirth(dob);
    expect(age.value).to.equal(15);
  });

  it('should mark age 10 as eligible', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 10);
    const age = Age.fromDateOfBirth(dob);
    expect(age.isEligible()).to.be.true;
  });

  it('should mark age 18 as eligible', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 18);
    const age = Age.fromDateOfBirth(dob);
    expect(age.isEligible()).to.be.true;
  });

  it('should mark age 9 as ineligible', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 9);
    const age = Age.fromDateOfBirth(dob);
    expect(age.isEligible()).to.be.false;
  });

  it('should mark age 19 as ineligible', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 19);
    const age = Age.fromDateOfBirth(dob);
    expect(age.isEligible()).to.be.false;
  });

  it('should throw on invalid date', () => {
    expect(() => Age.fromDateOfBirth('not-a-date')).to.throw();
  });

  it('should accept ISO date string', () => {
    const age = Age.fromDateOfBirth('2010-06-15');
    expect(age.value).to.be.at.least(15);
  });
});
