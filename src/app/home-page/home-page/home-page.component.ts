import { Component } from "@angular/core";
import { FormGroup, FormControl, Validators } from "@angular/forms";
import { typeRanges } from "src/app/data/classifications";
import { ScorePdfMappingService } from "src/app/services/score-pdf-mapping/score-pdf-mapping.service";
@Component({
  selector: "app-home-page",
  templateUrl: "./home-page.component.html",
  styleUrls: ["./home-page.component.scss"],
})
export class HomePageComponent {
  typeRanges = typeRanges;
  myForm: FormGroup;
  constructor(private mappingService: ScorePdfMappingService) {}

  genders = ["Male", "Female", "Other"];
  ageRange = ["Youth", "Adult"];
  languages = ["English", "Spanish", "Portuguese"];
  classes = ["A", "C"];
  stringForFile = "";

  ngOnInit(): void {
    this.myForm = new FormGroup({
      numberInput: new FormControl("", [
        Validators.required,
        Validators.pattern("^[0-9]*$"),
      ]),
      gender: new FormControl(null, Validators.required),
      ageRange: new FormControl(null, Validators.required),
      language: new FormControl(null, Validators.required),
      class: new FormControl(null, Validators.required),
    });
  }
  onSubmit(): void {
    let assessmentData: any = {
      age: this.myForm.value.ageRange,
      score: this.myForm.value.numberInput,
      language: this.myForm.value.language,
      gender: this.myForm.value.gender,
      class: this.myForm.value.class,
    };
    //this.mappingService.mapping(assessmentData);
    this.mappingService.generateFilePattern(
      this.myForm.value.language,
      this.myForm.value.ageRange,
      this.myForm.value.gender,
      this.myForm.value.class,
      this.myForm.value.numberInput
    );
    if (this.myForm.valid) {
      console.log(this.myForm.value);
    }
  }
}
