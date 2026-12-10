class Age {
  #years;
  #dob;

  constructor(years, dob) {
    this.#years = years;
    this.#dob = dob;
  }

  static fromDateOfBirth(dob) {
    const date = typeof dob === 'string' ? new Date(dob) : dob;
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date of birth');
    }
    const today = new Date();
    let years = today.getFullYear() - date.getFullYear();
    const m = today.getMonth() - date.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < date.getDate())) {
      years--;
    }
    return new Age(years, date);
  }

  get value() {
    return this.#years;
  }

  get dob() {
    return this.#dob;
  }

  isEligible(minAge = 10, maxAge = 18) {
    return this.#years >= minAge && this.#years <= maxAge;
  }

  toString() {
    return `${this.#years} years`;
  }
}

module.exports = { Age };
