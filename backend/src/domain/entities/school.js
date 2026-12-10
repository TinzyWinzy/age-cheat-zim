class School {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.province = data.province || null;
    this.zimsecCode = data.zimsecCode || data.zimsec_code || null;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      province: this.province,
      zimsec_code: this.zimsecCode,
    };
  }

  static fromDB(row) {
    return new School(row);
  }
}

module.exports = { School };
